import { z } from "zod";
import { router, protectedProcedure } from "../trpc/index";
import { appointmentCommands } from "../cqrs/appointment/appointment.commands";
import { APPOINTMENT_STATUSES } from "../cqrs/appointment/appointment.aggregate";
import { appointmentQueries } from "../cqrs/appointment/appointment.queries";
import { googleCalendarService } from "../services/google-calendar.service";
import { APPOINTMENT_SESSION_TYPES, APPOINTMENT_TYPES } from "../db/schema";
import { assertClinicMembership, assertPatientOwnership, assertRoomAccess } from "../lib/ownership";
import { optionalHttpUrl } from "../utils/url.utils";
import { consumeOAuthState, issueOAuthState } from "../lib/oauth-state";
import { TRPCError } from "@trpc/server";
import { billingService } from "../services/billing.service";
import { featureFlagService } from "../services/feature-flag.service";
import { availabilityService } from "../services/availability.service";
import { TIME_HHMM } from "../lib/work-schedule";
import { MAX_REMINDER_MINUTES } from "../lib/reminder";
import { localDay } from "../lib/work-schedule";
import { dayOffset, MAX_SERIES_WEEKS, seriesTooLong, shiftDays, weeklyDates } from "../lib/series";
import { appointmentSeriesService } from "../services/appointment-series.service";
import { t } from "../i18n";

const dateInput = z.string().or(z.date()).transform((val) => new Date(val));
const timeInput = z.string().regex(TIME_HHMM, { error: () => t("validation.time") });

const periodInput = z.object({ from: dateInput, to: dateInput });

const confirmField = { allowScheduleConflicts: z.boolean().optional().default(false) };
const roomField = { roomId: z.string().min(1).optional().nullable() };

async function resolveRoom(psychologistId: string, input: { roomId?: string | null }) {
    if (!input.roomId) return { roomId: null, clinicId: null };
    const room = await assertRoomAccess(input.roomId, psychologistId);
    return { roomId: room.id, clinicId: room.clinicId };
}

async function assertSlotAccepted(
    psychologistId: string,
    input: {
        date: Date;
        startTime: string;
        endTime: string;
        status: string;
        allowScheduleConflicts: boolean;
        roomId: string | null;
    },
    excludeId?: string
) {
    if (input.startTime >= input.endTime) {
        throw new TRPCError({ code: "BAD_REQUEST", message: t("appointment.endAfterStart") });
    }
    if (input.status === "cancelled") return;

    const { conflicts, roomConflicts, outsideSchedule } = await availabilityService.checkSlot(psychologistId, {
        date: input.date,
        startTime: input.startTime,
        endTime: input.endTime,
        excludeId,
        roomId: input.roomId,
    });

    if (roomConflicts.length > 0) {
        const busy = roomConflicts
            .map((c) =>
                t("appointment.roomConflict", {
                    start: c.startTime,
                    end: c.endTime,
                    who: c.isOwn ? t("appointment.ownSession") : c.psychologistName,
                })
            )
            .join(", ");
        throw new TRPCError({
            code: "CONFLICT",
            message: t("appointment.roomBusy", { conflicts: busy }),
        });
    }

    if (input.allowScheduleConflicts) return;

    const problems: string[] = [];
    if (conflicts.length > 0) {
        const ranges = conflicts.map((c) => t("appointment.timeRange", { start: c.startTime, end: c.endTime })).join(", ");
        problems.push(t("appointment.sessionConflict", { ranges }));
    }
    if (outsideSchedule) problems.push(t("appointment.outsideSchedule"));

    if (problems.length > 0) {
        const [first, second] = problems;
        throw new TRPCError({
            code: "CONFLICT",
            message: second
                ? t("appointment.confirmTwo", { first, second })
                : t("appointment.confirmOne", { first }),
        });
    }
}

interface SlotToCheck {
    date: Date;
    startTime: string;
    endTime: string;
    excludeId?: string;
}

const DAY_MONTH = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit", timeZone: "America/Sao_Paulo" });

function datesLabel(dates: Date[]): string {
    const shown = dates.slice(0, 5).map((d) => DAY_MONTH.format(d)).join(", ");
    return dates.length > 5 ? t("appointment.moreDates", { dates: shown, more: dates.length - 5 }) : shown;
}

async function checkSlots(
    psychologistId: string,
    slots: SlotToCheck[],
    scope: { roomId: string | null; clinicId?: string | null },
    ignoreIds: string[] = []
) {
    const ignored = new Set(ignoreIds);
    return Promise.all(
        slots.map(async (slot) => {
            const result = await availabilityService.checkSlot(psychologistId, { ...slot, ...scope });
            return {
                ...result,
                date: slot.date,
                conflicts: result.conflicts.filter((c) => !ignored.has(c.id)),
                roomConflicts: result.roomConflicts.filter((c) => !ignored.has(c.id)),
            };
        })
    );
}

async function assertSlotsAccepted(
    psychologistId: string,
    slots: SlotToCheck[],
    options: { roomId: string | null; allowScheduleConflicts: boolean; ignoreIds?: string[] }
) {
    for (const slot of slots) {
        if (slot.startTime >= slot.endTime) {
            throw new TRPCError({ code: "BAD_REQUEST", message: t("appointment.endAfterStart") });
        }
    }
    const results = await checkSlots(psychologistId, slots, { roomId: options.roomId }, options.ignoreIds);

    const roomBusy = results.filter((r) => r.roomConflicts.length > 0).map((r) => r.date);
    if (roomBusy.length > 0) {
        throw new TRPCError({
            code: "CONFLICT",
            message: t("appointment.roomBusyDates", { count: roomBusy.length, dates: datesLabel(roomBusy) }),
        });
    }

    if (options.allowScheduleConflicts) return;

    const busy = results.filter((r) => r.conflicts.length > 0 || r.outsideSchedule).map((r) => r.date);
    if (busy.length > 0) {
        throw new TRPCError({
            code: "CONFLICT",
            message: t("appointment.confirmDates", {
                busy: busy.length,
                total: slots.length,
                dates: datesLabel(busy),
            }),
        });
    }
}

async function resolveRoomScope(psychologistId: string, input: { roomId?: string | null; clinicId?: string | null }) {
    if (input.roomId) {
        const room = await assertRoomAccess(input.roomId, psychologistId);
        return { roomId: room.id, clinicId: room.clinicId };
    }
    if (input.clinicId) {
        await assertClinicMembership(input.clinicId, psychologistId);
        return { roomId: null, clinicId: input.clinicId };
    }
    return { roomId: null, clinicId: null };
}

const repeatField = z
    .object({
        count: z.number().int().min(1).max(MAX_SERIES_WEEKS).optional(),
        until: dateInput.optional(),
    })
    .refine((r) => (r.count === undefined) !== (r.until === undefined), {
        error: () => t("appointment.repeatRequired"),
    });

const MAX_CHECKED_SLOTS = 260;

const scopeField = { scope: z.enum(["only", "following"]).optional().default("only") };

const reminderFields = {
    reminderEnabled: z.boolean().optional().default(false),
    reminderMinutesBefore: z.number().int().positive().max(MAX_REMINDER_MINUTES).optional(),
};

export const appointmentRouter = router({
    list: protectedProcedure.input(periodInput.optional()).query(async ({ ctx, input }) => {
        return appointmentQueries.list(ctx.session.user.id, input);
    }),

    seriesMembers: protectedProcedure
        .input(z.object({ seriesId: z.string().min(1) }))
        .query(async ({ ctx, input }) => {
            return appointmentQueries.seriesMembers(ctx.session.user.id, input.seriesId);
        }),

    endingSeries: protectedProcedure.input(periodInput).query(async ({ ctx, input }) => {
        return appointmentQueries.lastOfSeriesEnding(ctx.session.user.id, input);
    }),

    create: protectedProcedure
        .input(
            z.object({
                patientId: z.string().min(1),
                date: dateInput,
                startTime: timeInput,
                endTime: timeInput,
                status: z.string().min(1),
                sessionType: z.enum(APPOINTMENT_SESSION_TYPES),
                type: z.enum(APPOINTMENT_TYPES),
                notes: z.string().optional(),
                meetingUrl: optionalHttpUrl,
                repeat: repeatField.optional(),
                skipDates: z.array(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)).max(MAX_SERIES_WEEKS).optional(),
                seriesId: z.string().min(1).optional(),
                ...reminderFields,
                ...confirmField,
                ...roomField,
            })
        )
        .mutation(async ({ ctx, input }) => {
            const psychologistId = ctx.session.user.id;
            await assertPatientOwnership(input.patientId, psychologistId);
            const room = await resolveRoom(psychologistId, input);
            const { allowScheduleConflicts, repeat, skipDates, seriesId: existingSeriesId, ...data } = input;

            if (!repeat) {
                if (existingSeriesId) {
                    throw new TRPCError({ code: "BAD_REQUEST", message: t("appointment.extendWeeks") });
                }
                await assertSlotAccepted(psychologistId, { ...input, roomId: room.roomId });
                const id = await appointmentCommands.schedule({
                    ...data,
                    ...room,
                    isRecurring: false,
                    psychologistId,
                });
                return { id, ids: [id], success: true };
            }

            if (repeat.until && (repeat.until < input.date || seriesTooLong(input.date, repeat.until))) {
                throw new TRPCError({
                    code: "BAD_REQUEST",
                    message: t("appointment.seriesRange", { max: MAX_SERIES_WEEKS }),
                });
            }
            if (existingSeriesId) {
                await appointmentSeriesService.assertSeriesOwnership(psychologistId, existingSeriesId);
            }

            const skipped = new Set(skipDates ?? []);
            const dates = weeklyDates(input.date, repeat).filter((d) => !skipped.has(localDay(d).key));
            if (dates.length === 0) {
                throw new TRPCError({ code: "BAD_REQUEST", message: t("appointment.noDatesLeft") });
            }

            if (input.status !== "cancelled") {
                await assertSlotsAccepted(
                    psychologistId,
                    dates.map((date) => ({ date, startTime: input.startTime, endTime: input.endTime })),
                    { roomId: room.roomId, allowScheduleConflicts }
                );
            }

            const seriesId = existingSeriesId ?? crypto.randomUUID();
            const ids = await appointmentCommands.scheduleSeries(
                dates.map((date) => ({ ...data, ...room, date, isRecurring: true, seriesId, psychologistId }))
            );

            return { id: ids[0], ids, success: true };
        }),

    update: protectedProcedure
        .input(
            z.object({
                id: z.string().min(1),
                patientId: z.string().min(1),
                date: dateInput,
                startTime: timeInput,
                endTime: timeInput,
                status: z.string().min(1),
                sessionType: z.enum(APPOINTMENT_SESSION_TYPES),
                type: z.enum(APPOINTMENT_TYPES),
                notes: z.string().optional(),
                meetingUrl: optionalHttpUrl,
                ...reminderFields,
                ...confirmField,
                ...roomField,
                ...scopeField,
            })
        )
        .mutation(async ({ ctx, input }) => {
            const psychologistId = ctx.session.user.id;
            await assertPatientOwnership(input.patientId, psychologistId);
            const room = await resolveRoom(psychologistId, input);
            const { allowScheduleConflicts, scope, ...data } = input;

            const sessions =
                scope === "following" ? await appointmentSeriesService.sessionsFrom(psychologistId, input.id) : [];
            const [current, ...rest] = sessions;
            const later = rest.filter((session) => session.status !== "missed");
            if (input.status === "missed") {
                const stored = await appointmentQueries.getOwn(psychologistId, input.id);
                const moved = stored && (dayOffset(stored.date, input.date) !== 0 || stored.startTime !== input.startTime);
                if (stored?.status === "missed" && moved) {
                    throw new TRPCError({ code: "BAD_REQUEST", message: t("appointment.missedCannotMove") });
                }
            }

            if (!current || later.length === 0) {
                await assertSlotAccepted(psychologistId, { ...input, roomId: room.roomId }, input.id);
                await appointmentCommands.reschedule({ ...data, ...room, psychologistId });
                return { success: true, updated: 1 };
            }

            const shift = dayOffset(current.date, input.date);
            const moved = later.map((s) => ({ id: s.id, date: shiftDays(s.date, shift), status: s.status }));
            const slots = [
                ...(input.status === "cancelled" ? [] : [{ date: input.date, excludeId: input.id }]),
                ...moved.filter((s) => s.status !== "cancelled").map((s) => ({ date: s.date, excludeId: s.id })),
            ].map((s) => ({ ...s, startTime: input.startTime, endTime: input.endTime }));

            await assertSlotsAccepted(psychologistId, slots, {
                roomId: room.roomId,
                allowScheduleConflicts,
                ignoreIds: sessions.map((s) => s.id),
            });

            await appointmentCommands.rescheduleSeries({
                current: { ...data, ...room, psychologistId },
                following: moved.map((session) => ({
                    id: session.id,
                    change: {
                        patientId: input.patientId,
                        date: session.date,
                        startTime: input.startTime,
                        endTime: input.endTime,
                        sessionType: input.sessionType,
                        type: input.type,
                        meetingUrl: input.meetingUrl,
                        ...room,
                        reminderEnabled: input.reminderEnabled,
                        reminderMinutesBefore: input.reminderMinutesBefore,
                    },
                })),
            });

            return { success: true, updated: later.length + 1 };
        }),

    setStatus: protectedProcedure
        .input(
            z.object({
                id: z.string().min(1),
                status: z.enum(APPOINTMENT_STATUSES),
                chargeMissed: z.boolean().optional(),
            })
        )
        .mutation(async ({ ctx, input }) => {
            const psychologistId = ctx.session.user.id;
            const session = await appointmentQueries.getOwn(psychologistId, input.id);
            if (!session) throw new TRPCError({ code: "NOT_FOUND", message: t("notFound.appointment") });
            if (session.status === "cancelled" && input.status !== "cancelled") {
                await assertSlotAccepted(psychologistId, { ...session, status: input.status, allowScheduleConflicts: true });
            }
            await appointmentCommands.changeStatus({ ...input, psychologistId });
            if (!(await featureFlagService.isEnabled("pagamentos", psychologistId))) {
                return { charged: false, missingPrice: false };
            }
            return billingService.chargeResult(psychologistId, input.id);
        }),

    checkSlots: protectedProcedure
        .input(
            z.object({
                slots: z
                    .array(
                        z.object({
                            date: dateInput,
                            startTime: timeInput,
                            endTime: timeInput,
                            excludeId: z.string().optional(),
                        })
                    )
                    .min(1)
                    .max(MAX_CHECKED_SLOTS),
                ignoreIds: z.array(z.string()).max(MAX_CHECKED_SLOTS).optional(),
                roomId: z.string().min(1).optional().nullable(),
                clinicId: z.string().min(1).optional().nullable(),
            })
        )
        .mutation(async ({ ctx, input }) => {
            const scope = await resolveRoomScope(ctx.session.user.id, input);
            const results = await checkSlots(ctx.session.user.id, input.slots, scope, input.ignoreIds);
            return results.map((r) => ({
                date: localDay(r.date).key,
                conflicts: r.conflicts,
                roomConflicts: r.roomConflicts,
                outsideSchedule: r.outsideSchedule,
            }));
        }),

    checkSlot: protectedProcedure
        .input(
            z.object({
                date: dateInput,
                startTime: timeInput,
                endTime: timeInput,
                excludeId: z.string().optional(),
                roomId: z.string().min(1).optional().nullable(),
                clinicId: z.string().min(1).optional().nullable(),
            })
        )
        .query(async ({ ctx, input }) => {
            const scope = await resolveRoomScope(ctx.session.user.id, input);
            return availabilityService.checkSlot(ctx.session.user.id, { ...input, ...scope });
        }),

    freeSlots: protectedProcedure
        .input(
            z.object({
                date: dateInput,
                excludeId: z.string().optional(),
                roomId: z.string().min(1).optional().nullable(),
                clinicId: z.string().min(1).optional().nullable(),
            })
        )
        .query(async ({ ctx, input }) => {
            const scope = await resolveRoomScope(ctx.session.user.id, input);
            return availabilityService.freeSlots(ctx.session.user.id, { ...input, ...scope });
        }),

    delete: protectedProcedure
        .input(
            z.object({
                id: z.string().min(1),
                ...scopeField,
            })
        )
        .mutation(async ({ ctx, input }) => {
            const psychologistId = ctx.session.user.id;
            if (input.scope === "only") {
                await appointmentCommands.cancel({ id: input.id, psychologistId });
                return { success: true, deleted: 1 };
            }
            const ids = (await appointmentSeriesService.sessionsFrom(psychologistId, input.id)).map((s) => s.id);
            await appointmentCommands.cancelMany({ ids, psychologistId });
            return { success: true, deleted: ids.length };
        }),

    isConnectedGoogle: protectedProcedure.query(async ({ ctx }) => {
        return googleCalendarService.isConnected(ctx.session.user.id);
    }),

    syncGoogle: protectedProcedure.mutation(async ({ ctx }) => {
        return googleCalendarService.syncEvents(ctx.session.user.id);
    }),

    resolveGoogleEvents: protectedProcedure
        .input(
            z.object({
                decisions: z
                    .array(
                        z.object({
                            key: z.string().min(1).max(1024),
                            patientId: z.string().min(1).optional().nullable(),
                            newPatientName: z.string().trim().min(1).max(200).optional(),
                        })
                    )
                    .min(1)
                    .max(500),
            })
        )
        .mutation(async ({ ctx, input }) => {
            return googleCalendarService.resolveEvents(ctx.session.user.id, input.decisions);
        }),

    disconnectGoogle: protectedProcedure.mutation(async ({ ctx }) => {
        await googleCalendarService.disconnect(ctx.session.user.id);
        return { success: true };
    }),

    getGoogleAuthUrl: protectedProcedure.query(async ({ ctx }) => {
        const clientId = process.env.GOOGLE_CLIENT_ID || "";
        const redirectUri = process.env.GOOGLE_REDIRECT_URI || "http://localhost:5173/google-callback";
        const scope = "https://www.googleapis.com/auth/calendar.readonly";
        const url = `https://accounts.google.com/o/oauth2/v2/auth?` + new URLSearchParams({
            client_id: clientId,
            redirect_uri: redirectUri,
            response_type: "code",
            scope: scope,
            access_type: "offline",
            prompt: "consent",
            state: issueOAuthState(ctx.session.user.id),
        }).toString();
        return { url };
    }),

    connectGoogleCalendar: protectedProcedure
        .input(z.object({ code: z.string(), state: z.string() }))
        .mutation(async ({ ctx, input }) => {
            if (!consumeOAuthState(input.state, ctx.session.user.id)) {
                throw new TRPCError({
                    code: "FORBIDDEN",
                    message: t("google.linkExpired"),
                });
            }
            await googleCalendarService.connect(ctx.session.user.id, input.code);
            return { success: true };
        }),
});
