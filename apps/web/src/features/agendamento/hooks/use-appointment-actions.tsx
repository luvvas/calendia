import { useRef } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { i18n } from "@/i18n";
import { trpc, type RouterInputs, type RouterOutputs } from "@/lib/trpc";
import { logger } from "@/lib/logger";
import type { AppointmentFormValues } from "../appointment-schema";
import { appointmentToPayload, seriesRepeatOf, toAppointmentPayload } from "../mappers";
import { STATUS_FROM_API, STATUS_TO_API, type Appointment, type CardStatus } from "../types";
import { formatWeekdayDate } from "../lib/dates";
import { addDays, dayDiff, laterInSeries, weeklyDates, type SeriesRepeat } from "../lib/series";
import { problemDates, useSeriesPrompts, type SeriesScope, type SlotCheckResults } from "../components/series-prompts";

type CreatePayload = RouterInputs["appointment"]["create"];
type SlotInput = RouterInputs["appointment"]["checkSlots"]["slots"][number];

type LaterSession = RouterOutputs["appointment"]["seriesMembers"][number] & { isMine: boolean };

const SAVED_KEYS = {
    concluido: "agendamento:outcome.saved.completed",
    faltou: "agendamento:outcome.saved.missed",
    cancelado: "agendamento:outcome.saved.cancelled",
    confirmado: "agendamento:outcome.saved.confirmed",
} as const satisfies Record<CardStatus, string>;

class PrecheckFailed extends Error {}

export interface TargetSlot {
    date: Date;
    startTime: string;
    endTime: string;
}

function movedLabel(slot: TargetSlot): string {
    return `${formatWeekdayDate(slot.date).replace(".", "")}, ${slot.startTime}`;
}

function withoutConfirmed(results: SlotCheckResults, confirmedIndex: number): SlotCheckResults {
    const confirmed = results[confirmedIndex];
    if (!confirmed || confirmed.roomConflicts.length > 0) return results;
    return results.map((r, i) => (i === confirmedIndex ? { ...r, conflicts: [], outsideSchedule: false } : r));
}

export function useAppointmentActions() {
    const utils = trpc.useUtils();
    const { askScope, askConflicts, dialogs } = useSeriesPrompts();
    const navigate = useNavigate();
    const busy = useRef(false);

    const invalidate = () => {
        utils.appointment.invalidate();
        utils.billing.invalidate();
    };

    const createMutation = trpc.appointment.create.useMutation({
        onSuccess: invalidate,
        onError: (err) => toast.error(i18n.t("agendamento:toast.createError", { message: err.message })),
    });
    const updateMutation = trpc.appointment.update.useMutation({
        onSuccess: invalidate,
        onError: (err) => toast.error(i18n.t("agendamento:toast.updateError", { message: err.message })),
    });
    const deleteMutation = trpc.appointment.delete.useMutation({
        onSuccess: invalidate,
        onError: (err) => toast.error(i18n.t("agendamento:toast.deleteError", { message: err.message })),
    });

    const statusMutation = trpc.appointment.setStatus.useMutation({
        onSuccess: invalidate,
        onError: (err) => toast.error(i18n.t("agendamento:toast.updateError", { message: err.message })),
    });

    async function precheck(
        slots: SlotInput[],
        options: { roomId: string | null | undefined; ignoreIds?: string[]; allowSkip: boolean; confirmedIndex?: number }
    ): Promise<{ skipDates: string[]; force: boolean } | null> {
        if (slots.length === 0) return { skipDates: [], force: false };
        let raw: SlotCheckResults;
        try {
            raw = await utils.client.appointment.checkSlots.mutate({
                slots,
                roomId: options.roomId || null,
                ignoreIds: options.ignoreIds,
            });
        } catch (error) {
            const message = error instanceof Error ? error.message : i18n.t("agendamento:toast.tryAgain");
            toast.error(i18n.t("agendamento:toast.checkError", { message }));
            throw new PrecheckFailed();
        }
        const results = withoutConfirmed(raw, options.confirmedIndex ?? -1);
        const problems = problemDates(results);
        if (problems.length === 0) return { skipDates: [], force: false };
        const choice = await askConflicts(results, slots.length, options.allowSkip);
        if (!choice) return null;
        if (choice === "skip") return { skipDates: problems.map((p) => p.date), force: false };
        return { skipDates: [], force: true };
    }

    async function laterSessions(appointment: Appointment): Promise<LaterSession[]> {
        if (!appointment.seriesId) return [];
        try {
            const members = await utils.appointment.seriesMembers.fetch({ seriesId: appointment.seriesId }, { staleTime: 0 });
            return laterInSeries(members.map((m) => ({ ...m, isMine: true })), appointment);
        } catch (error) {
            const message = error instanceof Error ? error.message : i18n.t("agendamento:toast.tryAgain");
            toast.error(i18n.t("agendamento:toast.checkError", { message }));
            throw new PrecheckFailed();
        }
    }

    async function scopeFor(later: LaterSession[], action: "edit" | "delete" | "move"): Promise<SeriesScope | null> {
        return later.length === 0 ? "only" : askScope(action);
    }

    function movedSlots(
        appointment: Appointment,
        laterInScope: LaterSession[],
        target: TargetSlot,
        status: string
    ) {
        const shift = dayDiff(appointment.date, target.date);
        const staysPut = (a: LaterSession) => ["cancelado", "faltou"].includes(STATUS_FROM_API[a.status]);
        const slots: SlotInput[] = [
            ...(status === "cancelled" ? [] : [{ date: target.date, excludeId: appointment.id }]),
            ...laterInScope
                .filter((a) => !staysPut(a))
                .map((a) => ({ date: addDays(a.date, shift), excludeId: a.id })),
        ].map((s) => ({ ...s, startTime: target.startTime, endTime: target.endTime }));
        return { slots, ignoreIds: [appointment.id, ...laterInScope.map((a) => a.id)] };
    }

    async function createSeries(
        payload: CreatePayload,
        repeat: SeriesRepeat,
        options: { seriesId?: string; firstConfirmed?: boolean } = {}
    ): Promise<boolean> {
        const dates = weeklyDates(new Date(payload.date), repeat);
        const pre =
            payload.status === "cancelled"
                ? { skipDates: [], force: false }
                : await precheck(
                      dates.map((date) => ({ date, startTime: payload.startTime, endTime: payload.endTime })),
                      { roomId: payload.roomId, allowSkip: true, confirmedIndex: options.firstConfirmed ? 0 : -1 }
                  );
        if (!pre) return false;
        if (pre.skipDates.length >= dates.length) {
            toast.error(i18n.t("agendamento:toast.allDatesTaken"));
            return false;
        }
        const { ids } = await createMutation.mutateAsync({
            ...payload,
            repeat: "count" in repeat ? { count: repeat.count } : { until: repeat.until },
            skipDates: pre.skipDates,
            seriesId: options.seriesId,
            allowScheduleConflicts: !!payload.allowScheduleConflicts || pre.force,
        });
        toast.success(i18n.t("agendamento:toast.seriesCreated", { count: ids.length }));
        return true;
    }

    async function save(values: AppointmentFormValues, editing: Appointment | null): Promise<boolean> {
        const payload = toAppointmentPayload(values);
        try {
            if (!editing) {
                const repeat = seriesRepeatOf(values);
                if (repeat) return await createSeries(payload, repeat, { firstConfirmed: payload.allowScheduleConflicts });
                await createMutation.mutateAsync(payload);
                toast.success(i18n.t("agendamento:toast.created"));
                return true;
            }

            const later = await laterSessions(editing);
            const scope = await scopeFor(later, "edit");
            if (!scope) return false;
            let allowScheduleConflicts = !!payload.allowScheduleConflicts;
            if (scope === "following") {
                const { slots, ignoreIds } = movedSlots(editing, later, values, payload.status);
                const pre = await precheck(slots, {
                    roomId: payload.roomId,
                    ignoreIds,
                    allowSkip: false,
                    confirmedIndex: allowScheduleConflicts ? slots.findIndex((slot) => slot.excludeId === editing.id) : -1,
                });
                if (!pre) return false;
                allowScheduleConflicts = allowScheduleConflicts || pre.force;
            }
            const { updated } = await updateMutation.mutateAsync({
                id: editing.id,
                ...payload,
                scope,
                allowScheduleConflicts,
            });
            toast.success(
                updated > 1
                    ? i18n.t("agendamento:toast.updatedMany", { count: updated })
                    : i18n.t("agendamento:toast.updated")
            );
            return true;
        } catch (error) {
            if (!(error instanceof PrecheckFailed)) logger.error("Erro ao salvar o agendamento", error);
            return false;
        }
    }

    async function remove(appointment: Appointment): Promise<boolean> {
        try {
            const later = await laterSessions(appointment);
            const scope = await scopeFor(later, "delete");
            if (!scope) return false;
            if (later.length === 0 && !window.confirm(i18n.t("agendamento:toast.deleteConfirm"))) return false;
            const { deleted } = await deleteMutation.mutateAsync({ id: appointment.id, scope });
            toast.success(
                deleted > 1
                    ? i18n.t("agendamento:toast.deletedMany", { count: deleted })
                    : i18n.t("agendamento:toast.deleted")
            );
            return true;
        } catch (error) {
            if (!(error instanceof PrecheckFailed)) logger.error("Erro ao excluir o agendamento", error);
            return false;
        }
    }

    async function move(appointment: Appointment, target: TargetSlot): Promise<boolean> {
        const unchanged =
            dayDiff(appointment.date, target.date) === 0 &&
            appointment.startTime === target.startTime &&
            appointment.endTime === target.endTime;
        if (unchanged) return false;

        try {
            const later = await laterSessions(appointment);
            const scope = await scopeFor(later, "move");
            if (!scope) return false;

            const original = appointmentToPayload(appointment, appointment);
            const { slots, ignoreIds } = movedSlots(appointment, scope === "following" ? later : [], target, original.status);
            const pre = await precheck(slots, { roomId: appointment.roomId, ignoreIds, allowSkip: false });
            if (!pre) return false;

            await updateMutation.mutateAsync({
                id: appointment.id,
                ...appointmentToPayload(appointment, target),
                scope,
                allowScheduleConflicts: pre.force,
            });

            toast.success(i18n.t("agendamento:toast.moved", { when: movedLabel(target) }), {
                action: {
                    label: i18n.t("agendamento:toast.undo"),
                    onClick: () => {
                        updateMutation
                            .mutateAsync({ id: appointment.id, ...original, scope, allowScheduleConflicts: true })
                            .then(() => toast.success(i18n.t("agendamento:toast.moveUndone")))
                            .catch((error) => logger.error("Erro ao desfazer a remarcação", error));
                    },
                },
            });
            return true;
        } catch (error) {
            if (!(error instanceof PrecheckFailed)) logger.error("Erro ao remarcar o agendamento", error);
            return false;
        }
    }

    async function setOutcome(appointment: Appointment, outcome: CardStatus, chargeMissed = false): Promise<boolean> {
        try {
            const { charged, missingPrice } = await statusMutation.mutateAsync({
                id: appointment.id,
                status: STATUS_TO_API[outcome],
                chargeMissed,
            });
            const saved = i18n.t(SAVED_KEYS[outcome]);
            if (missingPrice && outcome !== "confirmado") {
                toast.warning(i18n.t("agendamento:outcome.missingPrice", { saved, name: appointment.patient.name }), {
                    duration: 10_000,
                    action: {
                        label: i18n.t("agendamento:outcome.setPrice"),
                        onClick: () => navigate("/financeiro?aba=receber"),
                    },
                });
                return true;
            }
            toast.success(charged ? i18n.t("agendamento:outcome.charged", { saved }) : saved, {
                action: {
                    label: i18n.t("agendamento:toast.undo"),
                    onClick: () => {
                        statusMutation
                            .mutateAsync({ id: appointment.id, status: STATUS_TO_API[appointment.status] })
                            .then(() => toast.success(i18n.t("agendamento:outcome.undone")))
                            .catch((error) => logger.error("Erro ao desfazer o status da sessão", error));
                    },
                },
            });
            return true;
        } catch (error) {
            logger.error("Erro ao registrar o que aconteceu na sessão", error);
            return false;
        }
    }

    async function extendSeries(last: Appointment, weeks: number): Promise<boolean> {
        if (!last.seriesId) return false;
        const date = addDays(last.date, 7);
        const base = appointmentToPayload(last, { date, startTime: last.startTime, endTime: last.endTime });
        try {
            return await createSeries(
                { ...base, notes: undefined, status: last.status === "confirmado" ? "confirmed" : "pending" },
                { count: weeks },
                { seriesId: last.seriesId }
            );
        } catch (error) {
            if (!(error instanceof PrecheckFailed)) logger.error("Erro ao estender a série", error);
            return false;
        }
    }

    function exclusive<Args extends unknown[]>(action: (...args: Args) => Promise<boolean>) {
        return async (...args: Args) => {
            if (busy.current) {
                toast.info(i18n.t("agendamento:toast.busy"));
                return false;
            }
            busy.current = true;
            try {
                return await action(...args);
            } finally {
                busy.current = false;
            }
        };
    }

    return {
        save: exclusive(save),
        remove: exclusive(remove),
        move: exclusive(move),
        extendSeries: exclusive(extendSeries),
        setOutcome: exclusive(setOutcome),
        dialogs,
    };
}
