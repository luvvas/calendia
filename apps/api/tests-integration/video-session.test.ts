/// <reference types="bun" />

import { describe, expect, it } from "bun:test";
import { createHash } from "crypto";
import { sql } from "drizzle-orm";
import { videoSessionService } from "../src/services/video-session.service";
import { anonymousCaller, createAppointment, createPatient, db, expectTrpcError, localDate, signUp } from "./setup/helpers";

async function rows<T = Record<string, any>>(query: ReturnType<typeof sql>) {
    return (await db.execute(query)) as unknown as T[];
}

const tokenFrom = (url: string) => url.split("/consulta/entrar/")[1];

describe("teleconsulta", () => {
    it("banco guarda só o hash do token; link público mostra só o primeiro nome", async () => {
        const ana = await signUp("Ana Beatriz Souza");
        const p = await createPatient(ana);
        const appointmentId = await createAppointment(ana, p);
        const session = await ana.caller.videoSession.create({ appointmentId });
        const token = tokenFrom(session.patientJoinUrl);
        expect(session.patientJoinUrl).toStartWith("http://localhost:5173/consulta/entrar/");
        expect(session.wsAuthToken.length).toBeGreaterThan(0);

        const [raw] = await rows(sql`select patient_token from video_session where id = ${session.sessionId}`);
        expect(raw.patient_token).not.toBe(token);
        expect(raw.patient_token).toBe(createHash("sha256").update(token).digest("hex"));

        const anon = await anonymousCaller();
        const validated = await anon.videoSession.validateToken({ token });
        expect(validated.sessionId).toBe(session.sessionId);
        expect(validated.psychologistName).toBe("Ana");
        expect(validated.iceServers).toEqual([{ urls: "stun:stun.l.google.com:19302" }]);
    });

    it("token desconhecido é NOT_FOUND; sessão encerrada ou expirada é PRECONDITION_FAILED", async () => {
        const ana = await signUp();
        const anon = await anonymousCaller();
        await expectTrpcError(anon.videoSession.validateToken({ token: "inventado" }), "NOT_FOUND");

        const ended = await ana.caller.videoSession.create({});
        await ana.caller.videoSession.end({ id: ended.sessionId });
        await expectTrpcError(anon.videoSession.validateToken({ token: tokenFrom(ended.patientJoinUrl) }), "PRECONDITION_FAILED");

        const expired = await ana.caller.videoSession.create({});
        await db.execute(sql`update video_session set expires_at = now() - interval '1 minute' where id = ${expired.sessionId}`);
        await expectTrpcError(anon.videoSession.validateToken({ token: tokenFrom(expired.patientJoinUrl) }), "PRECONDITION_FAILED");
    });

    it("outra psicóloga não lê nem encerra a sessão", async () => {
        const ana = await signUp();
        const bia = await signUp();
        const session = await ana.caller.videoSession.create({});

        await expectTrpcError(bia.caller.videoSession.get({ id: session.sessionId }), "NOT_FOUND");
        expect(await bia.caller.videoSession.end({ id: session.sessionId })).toEqual({ success: true });
        expect((await ana.caller.videoSession.get({ id: session.sessionId })).status).toBe("pending");
    });

    it("link enviado antes é o mesmo da chamada, vale até a sessão e não muda ao iniciar a chamada", async () => {
        const ana = await signUp();
        const anon = await anonymousCaller();
        const p = await createPatient(ana);
        const appointmentId = await createAppointment(ana, p, { date: localDate(20) });
        const { url } = await ana.caller.videoSession.patientLink({ appointmentId });
        const token = tokenFrom(url);
        expect((await ana.caller.videoSession.patientLink({ appointmentId })).url).toBe(url);

        await db.execute(sql`update video_session set expires_at = now() - interval '1 minute' where appointment_id = ${appointmentId}`);
        const { sessionId } = await anon.videoSession.validateToken({ token });
        expect(await videoSessionService.canPatientJoin(sessionId, token)).toBe(true);
        expect(await videoSessionService.canPatientJoin("outra", token)).toBe(false);

        const call = await ana.caller.videoSession.create({ appointmentId });
        expect(call).toMatchObject({ sessionId, patientJoinUrl: url });

    });

    it("encerrada: ver o link não reabre; iniciar de novo ou remarcar reabre", async () => {
        const ana = await signUp();
        const anon = await anonymousCaller();
        const p = await createPatient(ana);
        const appointmentId = await createAppointment(ana, p, { date: localDate(-1) });
        const { sessionId, patientJoinUrl } = await ana.caller.videoSession.create({ appointmentId });
        const token = tokenFrom(patientJoinUrl);
        await ana.caller.videoSession.end({ id: sessionId });

        expect((await ana.caller.videoSession.patientLink({ appointmentId })).url).toBe(patientJoinUrl);
        await expectTrpcError(anon.videoSession.validateToken({ token }), "PRECONDITION_FAILED");
        expect(await videoSessionService.canPatientJoin(sessionId, token)).toBe(false);

        expect((await ana.caller.videoSession.create({ appointmentId })).patientJoinUrl).toBe(patientJoinUrl);
        expect((await anon.videoSession.validateToken({ token })).sessionId).toBe(sessionId);

        await ana.caller.videoSession.end({ id: sessionId });
        await db.execute(sql`update appointment set date = ${localDate(7).toISOString()} where id = ${appointmentId}`);
        expect(await videoSessionService.canPatientJoin(sessionId, token)).toBe(true);
    });

    it("trocar o paciente ou cancelar a sessão invalida o link enviado", async () => {
        const ana = await signUp();
        const anon = await anonymousCaller();
        const first = await createPatient(ana);
        const second = await createPatient(ana);
        const appointmentId = await createAppointment(ana, first, { date: localDate(2) });
        const { url } = await ana.caller.videoSession.patientLink({ appointmentId });
        const { sessionId } = await anon.videoSession.validateToken({ token: tokenFrom(url) });

        await db.execute(sql`update appointment set patient_id = ${second} where id = ${appointmentId}`);
        await expectTrpcError(anon.videoSession.validateToken({ token: tokenFrom(url) }), "NOT_FOUND");
        expect(await videoSessionService.canPatientJoin(sessionId, tokenFrom(url))).toBe(false);
        const next = await ana.caller.videoSession.patientLink({ appointmentId });
        expect(next.url).not.toBe(url);

        await ana.caller.appointment.setStatus({ id: appointmentId, status: "cancelled" });
        await expectTrpcError(anon.videoSession.validateToken({ token: tokenFrom(next.url) }), "PRECONDITION_FAILED");
    });

    it("cada sessão tem o seu link, e o de sessão antiga vence", async () => {
        const ana = await signUp();
        const p = await createPatient(ana);
        const next = await createAppointment(ana, p, { date: localDate(3) });
        const past = await createAppointment(ana, p, { date: localDate(-10) });
        const [a, b] = [
            await ana.caller.videoSession.patientLink({ appointmentId: next }),
            await ana.caller.videoSession.patientLink({ appointmentId: past }),
        ];
        expect(a.url).not.toBe(b.url);
        await db.execute(sql`update video_session set expires_at = now() - interval '1 minute' where appointment_id = ${past}`);
        const anon = await anonymousCaller();
        await expectTrpcError(anon.videoSession.validateToken({ token: tokenFrom(b.url) }), "PRECONDITION_FAILED");
    });

    it("não cria sessão para agendamento alheio", async () => {
        const ana = await signUp();
        const bia = await signUp();
        const p = await createPatient(ana);
        const appointmentId = await createAppointment(ana, p);
        await expectTrpcError(bia.caller.videoSession.create({ appointmentId }), "FORBIDDEN");
        await expectTrpcError(bia.caller.videoSession.patientLink({ appointmentId }), "FORBIDDEN");
    });
});
