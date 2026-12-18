/// <reference types="bun" />

import { beforeEach, describe, expect, test } from "bun:test";
import {
    USER_ID,
    appointmentCommands,
    appointmentInput,
    appointmentSeriesService,
    availabilityService,
    callArg,
    caller,
    callerWithId,
    googleCalendarService,
    resetRouterTestState,
    state,
} from "../utils/router-test-utils";

beforeEach(resetRouterTestState);

async function googleState(c = caller()) {
    const { url } = await c.appointment.getGoogleAuthUrl();
    return new URL(url).searchParams.get("state")!;
}

describe("appointment API", () => {
    test("lists, creates, updates, and deletes appointments", async () => {
        await expect(caller().appointment.list()).resolves.toMatchObject([{ id: "appointment-1" }]);
        await expect(caller().appointment.create(appointmentInput())).resolves.toEqual({
            id: "appointment-1",
            ids: ["appointment-1"],
            success: true,
        });

        const scheduled = callArg(appointmentCommands.schedule) as any;
        expect(scheduled.psychologistId).toBe(USER_ID);
        expect(scheduled.date).toBeInstanceOf(Date);

        await expect(caller().appointment.update({ id: "appointment-1", ...appointmentInput() })).resolves.toEqual({
            success: true,
            updated: 1,
        });
        expect((callArg(appointmentCommands.reschedule) as any).psychologistId).toBe(USER_ID);

        await expect(caller().appointment.delete({ id: "appointment-1" })).resolves.toEqual({ success: true, deleted: 1 });
        expect(appointmentCommands.cancel).toHaveBeenCalledWith({
            id: "appointment-1",
            psychologistId: USER_ID,
        });
    });

    test("pede confirmação para conflito de horário ou fora do expediente", async () => {
        state.slotCheck = {
            conflicts: [{ id: "other", startTime: "09:30", endTime: "10:20", patientName: "Bia" }],
            roomConflicts: [],
            outsideSchedule: true,
            unchanged: false,
        };

        await expect(caller().appointment.create(appointmentInput())).rejects.toMatchObject({
            code: "CONFLICT",
            message: expect.stringContaining("09:30 às 10:20"),
        });
        await expect(
            caller().appointment.update({ id: "appointment-1", ...appointmentInput() })
        ).rejects.toMatchObject({ code: "CONFLICT", message: expect.stringContaining("fora do seu expediente") });
        expect(appointmentCommands.schedule).not.toHaveBeenCalled();
        expect(appointmentCommands.reschedule).not.toHaveBeenCalled();
        expect((callArg(availabilityService.checkSlot, 1, 1) as any).excludeId).toBe("appointment-1");

        await caller().appointment.create(appointmentInput({ allowScheduleConflicts: true }));
        const scheduled = callArg(appointmentCommands.schedule) as any;
        expect(scheduled).not.toHaveProperty("allowScheduleConflicts");
    });

    test("não pede confirmação ao cancelar nem quando o horário salvo não mudou", async () => {
        state.slotCheck = { conflicts: [], roomConflicts: [], freeRooms: null, outsideSchedule: null, unchanged: true };
        await expect(caller().appointment.update({ id: "appointment-1", ...appointmentInput() })).resolves.toEqual({
            success: true,
            updated: 1,
        });

        state.slotCheck = {
            conflicts: [{ id: "o", startTime: "09:00", endTime: "10:00" }],
            roomConflicts: [{ id: "r", startTime: "09:00", endTime: "10:00", psychologistName: "Ana", isOwn: false }],
            outsideSchedule: true,
        };
        await caller().appointment.update({ id: "appointment-1", ...appointmentInput({ status: "cancelled" }) });
        expect(appointmentCommands.reschedule).toHaveBeenCalledTimes(2);
    });

    test("sala ocupada bloqueia mesmo com a confirmação", async () => {
        state.slotCheck = {
            conflicts: [],
            roomConflicts: [{ id: "x", startTime: "09:00", endTime: "09:50", psychologistName: "Dra. Ana", isOwn: false }],
            outsideSchedule: false,
            unchanged: false,
        };
        await expect(
            caller().appointment.create(
                appointmentInput({ sessionType: "in_person", roomId: "room-1", allowScheduleConflicts: true })
            )
        ).rejects.toMatchObject({ code: "CONFLICT", message: expect.stringContaining("Dra. Ana") });
        expect(appointmentCommands.schedule).not.toHaveBeenCalled();
    });

    test("grava sala e clínica vindas do banco, também em sessão online atendida da sala", async () => {
        await caller().appointment.create(appointmentInput({ sessionType: "in_person", roomId: "room-1" }));
        expect(callArg(appointmentCommands.schedule)).toMatchObject({ roomId: "room-1", clinicId: "clinic-1" });
        expect((callArg(availabilityService.checkSlot, 0, 1) as any).roomId).toBe("room-1");

        await caller().appointment.create(appointmentInput({ sessionType: "online", roomId: "room-1" }));
        expect(callArg(appointmentCommands.schedule, 1)).toMatchObject({ roomId: "room-1", clinicId: "clinic-1" });

        await caller().appointment.create(appointmentInput({ sessionType: "online" }));
        expect(callArg(appointmentCommands.schedule, 2)).toMatchObject({ roomId: null, clinicId: null });
    });

    test("recusa sala de clínica da qual não é membro", async () => {
        state.roomAccessRows = [];
        await expect(
            caller().appointment.create(appointmentInput({ sessionType: "in_person", roomId: "room-alheia" }))
        ).rejects.toMatchObject({ code: "FORBIDDEN" });
        await expect(
            caller().appointment.freeSlots({ date: "2026-05-20T03:00:00.000Z", roomId: "room-alheia" })
        ).rejects.toMatchObject({ code: "FORBIDDEN" });
        expect(appointmentCommands.schedule).not.toHaveBeenCalled();
        expect(availabilityService.freeSlots).not.toHaveBeenCalled();
    });

    test("recusa horário inválido ou fim antes do início", async () => {
        await expect(caller().appointment.create(appointmentInput({ startTime: "9h" }))).rejects.toMatchObject({
            code: "BAD_REQUEST",
        });
        await expect(
            caller().appointment.create(appointmentInput({ startTime: "10:00", endTime: "09:00" }))
        ).rejects.toMatchObject({ code: "BAD_REQUEST" });
        await expect(
            caller().appointment.create(
                appointmentInput({ startTime: "10:00", endTime: "09:00", allowScheduleConflicts: true })
            )
        ).rejects.toMatchObject({ code: "BAD_REQUEST" });
    });

    test("expõe checkSlot e freeSlots do próprio psicólogo", async () => {
        await caller().appointment.checkSlot({ date: "2026-05-20T03:00:00.000Z", startTime: "09:00", endTime: "09:50" });
        expect(callArg(availabilityService.checkSlot, 0, 0)).toBe(USER_ID);

        await expect(caller().appointment.freeSlots({ date: "2026-05-20T03:00:00.000Z" })).resolves.toMatchObject({
            configured: true,
        });
        expect(callArg(availabilityService.freeSlots, 0, 0)).toBe(USER_ID);
    });

    test("rejects appointment writes when patient ownership is not found", async () => {
        state.ownedPatientRows = [];

        await expect(caller().appointment.create(appointmentInput())).rejects.toMatchObject({
            code: "FORBIDDEN",
        });
        expect(appointmentCommands.schedule).not.toHaveBeenCalled();
    });

    test("handles Google Calendar helpers", async () => {
        await expect(caller().appointment.isConnectedGoogle()).resolves.toBe(true);
        await expect(caller().appointment.syncGoogle()).resolves.toEqual({ imported: 1, updated: 0, pending: [] });

        const { url } = await caller().appointment.getGoogleAuthUrl();
        const parsed = new URL(url);
        expect(parsed.searchParams.get("client_id")).toBe("google-client");
        expect(parsed.searchParams.get("state")).not.toBe(USER_ID);
        expect(parsed.searchParams.get("state")!.length).toBeGreaterThanOrEqual(40);

        expect(googleCalendarService.isConnected).toHaveBeenCalledWith(USER_ID);
        expect(googleCalendarService.syncEvents).toHaveBeenCalledWith(USER_ID);
    });

    test("conecta o Google delegando a troca do código ao serviço", async () => {
        await expect(caller().appointment.connectGoogleCalendar({ code: "oauth-code", state: await googleState() })).resolves.toEqual({
            success: true,
        });
        expect(googleCalendarService.connect).toHaveBeenCalledWith(USER_ID, "oauth-code");
    });

    test("revisão e desconexão do Google usam o id da sessão", async () => {
        const decisions = [{ key: "serie-1", patientId: "patient-1" }, { key: "dentista", patientId: null }];
        await expect(caller().appointment.resolveGoogleEvents({ decisions })).resolves.toMatchObject({ imported: 2 });
        expect(googleCalendarService.resolveEvents).toHaveBeenCalledWith(USER_ID, decisions);

        await expect(caller().appointment.disconnectGoogle()).resolves.toEqual({ success: true });
        expect(googleCalendarService.disconnect).toHaveBeenCalledWith(USER_ID);
    });

    describe("série semanal", () => {
        const START = "2026-05-20T03:00:00.000Z";

        test("cria uma sessão por semana com o mesmo seriesId e pula as datas pedidas", async () => {
            const result = await caller().appointment.create(
                appointmentInput({ date: START, repeat: { count: 4 }, skipDates: ["2026-05-27"] })
            );
            expect(result.ids).toEqual(["appt-1", "appt-2", "appt-3"]);
            expect(appointmentCommands.schedule).not.toHaveBeenCalled();
            const calls = callArg(appointmentCommands.scheduleSeries) as any[];
            const seriesIds = new Set(calls.map((c: any) => c.seriesId));
            expect(seriesIds.size).toBe(1);
            expect([...seriesIds][0]).toEqual(expect.any(String));
            expect(calls.every((c: any) => c.isRecurring === true)).toBe(true);
            expect(calls.map((c: any) => c.date.toISOString().slice(0, 10))).toEqual([
                "2026-05-20",
                "2026-06-03",
                "2026-06-10",
            ]);
            expect(calls.every((c: any) => c.psychologistId === USER_ID)).toBe(true);
        });

        test("até uma data inclui a última semana e recusa série longa demais", async () => {
            await caller().appointment.create(
                appointmentInput({ date: START, repeat: { until: "2026-06-10T03:00:00.000Z" } })
            );
            expect(callArg(appointmentCommands.scheduleSeries) as any[]).toHaveLength(4);

            await expect(
                caller().appointment.create(appointmentInput({ date: START, repeat: { until: "2027-06-10T03:00:00.000Z" } }))
            ).rejects.toMatchObject({ code: "BAD_REQUEST" });
            await expect(
                caller().appointment.create(appointmentInput({ date: START, repeat: { count: 4, until: START } }))
            ).rejects.toMatchObject({ code: "BAD_REQUEST" });
        });

        test("conflito em qualquer data da série pede confirmação antes de criar", async () => {
            state.slotCheck = {
                conflicts: [{ id: "o", startTime: "09:00", endTime: "09:50", patientName: "Bia" }],
                roomConflicts: [],
                outsideSchedule: false,
                unchanged: false,
            };
            await expect(
                caller().appointment.create(appointmentInput({ date: START, repeat: { count: 3 } }))
            ).rejects.toMatchObject({ code: "CONFLICT", message: expect.stringContaining("3 de 3 datas") });
            expect(appointmentCommands.scheduleSeries).not.toHaveBeenCalled();

            await caller().appointment.create(
                appointmentInput({ date: START, repeat: { count: 3 }, allowScheduleConflicts: true })
            );
            expect(callArg(appointmentCommands.scheduleSeries) as any[]).toHaveLength(3);
        });

        test("estender uma série exige que ela seja da psicóloga", async () => {
            await caller().appointment.create(appointmentInput({ date: START, repeat: { count: 2 }, seriesId: "serie-1" }));
            expect(appointmentSeriesService.assertSeriesOwnership).toHaveBeenCalledWith(USER_ID, "serie-1");
            expect((callArg(appointmentCommands.scheduleSeries) as any[])[0].seriesId).toBe("serie-1");

            await expect(caller().appointment.create(appointmentInput({ seriesId: "serie-1" }))).rejects.toMatchObject({
                code: "BAD_REQUEST",
            });
        });

        test("editar esta e as próximas desloca as seguintes pelo mesmo número de dias", async () => {
            state.seriesSessions = [
                { id: "s1", date: new Date("2026-05-20T03:00:00.000Z"), status: "confirmed", seriesId: "x" },
                { id: "s2", date: new Date("2026-05-27T03:00:00.000Z"), status: "confirmed", seriesId: "x" },
                { id: "s3", date: new Date("2026-06-03T03:00:00.000Z"), status: "cancelled", seriesId: "x" },
            ];
            const result = await caller().appointment.update({
                id: "s1",
                ...appointmentInput({ date: "2026-05-21T03:00:00.000Z", startTime: "14:00", endTime: "14:50" }),
                scope: "following",
            });
            expect(result).toEqual({ success: true, updated: 3 });
            expect(appointmentSeriesService.sessionsFrom).toHaveBeenCalledWith(USER_ID, "s1");
            expect(availabilityService.checkSlot).toHaveBeenCalledTimes(2);
            expect(appointmentCommands.reschedule).not.toHaveBeenCalled();
            const batch = callArg(appointmentCommands.rescheduleSeries) as any;
            expect(batch.current).toMatchObject({ id: "s1", psychologistId: USER_ID, startTime: "14:00" });
            const changes = batch.following;
            expect(changes.map((c: any) => [c.id, c.change.date.toISOString().slice(0, 10), c.change.startTime])).toEqual([
                ["s2", "2026-05-28", "14:00"],
                ["s3", "2026-06-04", "14:00"],
            ]);
            expect(changes[0].change).not.toHaveProperty("notes");
            expect(changes[0].change).not.toHaveProperty("status");
        });

        test("conflitos com as próprias sessões da série não contam", async () => {
            state.seriesSessions = [
                { id: "s1", date: new Date("2026-05-20T03:00:00.000Z"), status: "confirmed", seriesId: "x" },
                { id: "s2", date: new Date("2026-05-27T03:00:00.000Z"), status: "confirmed", seriesId: "x" },
            ];
            state.slotCheck = {
                conflicts: [{ id: "s2", startTime: "09:00", endTime: "10:00", patientName: "Ana" }],
                roomConflicts: [],
                outsideSchedule: false,
                unchanged: false,
            };
            await expect(
                caller().appointment.update({ id: "s1", ...appointmentInput(), scope: "following" })
            ).resolves.toEqual({ success: true, updated: 2 });
        });

        test("excluir esta e as próximas cancela cada sessão pelo comando", async () => {
            state.seriesSessions = [{ id: "s5" }, { id: "s6" }, { id: "s7" }];
            await expect(caller().appointment.delete({ id: "s5", scope: "following" })).resolves.toEqual({
                success: true,
                deleted: 3,
            });
            expect(appointmentCommands.cancelMany).toHaveBeenCalledWith({ ids: ["s5", "s6", "s7"], psychologistId: USER_ID });
        });

        test("checkSlots devolve o resultado por data e ignora os ids pedidos", async () => {
            state.slotCheck = {
                conflicts: [
                    { id: "s2", startTime: "09:00", endTime: "10:00", patientName: "Ana" },
                    { id: "o", startTime: "09:30", endTime: "10:20", patientName: "Bia" },
                ],
                roomConflicts: [],
                outsideSchedule: false,
                unchanged: false,
            };
            const result = await caller().appointment.checkSlots({
                slots: [{ date: START, startTime: "09:00", endTime: "10:00" }],
                ignoreIds: ["s2"],
            });
            expect(result).toEqual([
                {
                    date: "2026-05-20",
                    conflicts: [{ id: "o", startTime: "09:30", endTime: "10:20", patientName: "Bia" }],
                    roomConflicts: [],
                    outsideSchedule: false,
                },
            ]);
            expect(callArg(availabilityService.checkSlot, 0, 0)).toBe(USER_ID);
        });
    });

    describe("cross-user appointment isolation", () => {
        test("appointment.create is FORBIDDEN when the patient belongs to another user", async () => {
            state.ownedPatientRows = [];
            const other = callerWithId("user-456");
            await expect(other.appointment.create(appointmentInput())).rejects.toMatchObject({ code: "FORBIDDEN" });
            expect(appointmentCommands.schedule).not.toHaveBeenCalled();
        });

        test("appointment.create injects the caller's ID as psychologistId", async () => {
            const other = callerWithId("user-456");
            await other.appointment.create(appointmentInput());
            expect((callArg(appointmentCommands.schedule) as any).psychologistId).toBe("user-456");
        });

        test("appointment.delete passes the caller's ID so another user cannot cancel", async () => {
            const other = callerWithId("user-456");
            await other.appointment.delete({ id: "appointment-1" });
            expect(appointmentCommands.cancel).toHaveBeenCalledWith({
                id: "appointment-1",
                psychologistId: "user-456",
            });
        });
    });

    describe("state do OAuth do Google (auditoria F3)", () => {
        test("recusa state ausente na URL, forjado, de outro usuário ou reutilizado", async () => {
            await expect(
                caller().appointment.connectGoogleCalendar({ code: "oauth-code", state: "forjado" })
            ).rejects.toMatchObject({ code: "FORBIDDEN" });

            const stateDeOutro = await googleState(callerWithId("user-456"));
            await expect(
                caller().appointment.connectGoogleCalendar({ code: "oauth-code", state: stateDeOutro })
            ).rejects.toMatchObject({ code: "FORBIDDEN" });

            const valido = await googleState();
            await expect(
                caller().appointment.connectGoogleCalendar({ code: "oauth-code", state: valido })
            ).resolves.toEqual({ success: true });
            await expect(
                caller().appointment.connectGoogleCalendar({ code: "oauth-code", state: valido })
            ).rejects.toMatchObject({ code: "FORBIDDEN" });
        });

        test("cada URL de autorização tem um state diferente", async () => {
            expect(await googleState()).not.toBe(await googleState());
        });
    });
});
