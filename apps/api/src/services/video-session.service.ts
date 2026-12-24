import { createHash, createHmac, randomUUID } from "crypto";
import { and, asc, eq } from "drizzle-orm";
import { db } from "../db";
import { appointment, user, videoSession } from "../db/schema";
import { getKeyRing } from "../lib/encryption";
import { localDateTime } from "../lib/work-schedule";

const HOUR_MS = 60 * 60 * 1000;
const CALL_VALIDITY_MS = 24 * HOUR_MS;
const APPOINTMENT_VALIDITY_MS = 48 * HOUR_MS;

const CANCELLED = ["cancelled", "cancelado"];

type Executor = Pick<typeof db, "insert">;

interface SessionOwner {
    psychologistId: string;
    appointmentId: string | null;
    patientId: string | null;
}

function tokenFor(sessionId: string, patientId: string | null, key: Buffer): string {
    return createHmac("sha256", key).update(`video-session:${sessionId}:${patientId ?? ""}`).digest("base64url");
}

function hashToken(token: string): string {
    return createHash("sha256").update(token).digest("hex");
}

function recoverToken(session: { id: string; patientToken: string }, patientId: string | null): string | undefined {
    return getKeyRing()
        .map((key) => tokenFor(session.id, patientId, key))
        .find((token) => hashToken(token) === session.patientToken);
}

async function insertSession(executor: Executor, { psychologistId, appointmentId, patientId }: SessionOwner) {
    const id = randomUUID();
    const patientToken = tokenFor(id, patientId, getKeyRing()[0]);
    await executor.insert(videoSession).values({
        id,
        psychologistId,
        appointmentId,
        patientToken: hashToken(patientToken),
        status: "pending",
        expiresAt: new Date(Date.now() + CALL_VALIDITY_MS),
    });
    return { id, patientToken };
}

async function forAppointment(
    psychologistId: string,
    appointmentId: string,
    { reopen, onlyPatientId }: { reopen: boolean; onlyPatientId?: string }
) {
    return db.transaction(async (tx) => {
        const [booked] = await tx
            .select({ patientId: appointment.patientId })
            .from(appointment)
            .where(and(eq(appointment.id, appointmentId), eq(appointment.psychologistId, psychologistId)))
            .for("update");
        const patientId = booked?.patientId ?? null;
        if (onlyPatientId && patientId !== onlyPatientId) throw new Error("Appointment patient changed");
        const sessions = await tx
            .select({ id: videoSession.id, patientToken: videoSession.patientToken })
            .from(videoSession)
            .where(and(eq(videoSession.appointmentId, appointmentId), eq(videoSession.psychologistId, psychologistId)))
            .orderBy(asc(videoSession.createdAt));

        for (const session of sessions) {
            const patientToken = recoverToken(session, patientId);
            if (!patientToken) continue;
            if (reopen) {
                await tx
                    .update(videoSession)
                    .set({ status: "pending", endedAt: null, expiresAt: new Date(Date.now() + CALL_VALIDITY_MS) })
                    .where(eq(videoSession.id, session.id));
            }
            return { id: session.id, patientToken };
        }
        return insertSession(tx, { psychologistId, appointmentId, patientId });
    });
}

async function findByToken(patientToken: string) {
    const [row] = await db
        .select({
            id: videoSession.id,
            patientToken: videoSession.patientToken,
            status: videoSession.status,
            expiresAt: videoSession.expiresAt,
            endedAt: videoSession.endedAt,
            psychologistName: user.name,
            booked: {
                patientId: appointment.patientId,
                status: appointment.status,
                date: appointment.date,
                startTime: appointment.startTime,
            },
        })
        .from(videoSession)
        .innerJoin(user, eq(videoSession.psychologistId, user.id))
        .leftJoin(appointment, eq(videoSession.appointmentId, appointment.id))
        .where(eq(videoSession.patientToken, hashToken(patientToken)));
    if (!row || !recoverToken(row, row.booked?.patientId ?? null)) return null;

    const { id, status, expiresAt, endedAt, psychologistName, booked } = row;
    if (!booked) return { id, status, expiresAt, psychologistName };

    const wasRescheduled = !!endedAt && localDateTime(booked.date, booked.startTime) > endedAt;
    return {
        id,
        psychologistName,
        status: CANCELLED.includes(booked.status) ? "cancelled" : wasRescheduled ? "pending" : status,
        expiresAt: new Date(Math.max(expiresAt.getTime(), booked.date.getTime() + APPOINTMENT_VALIDITY_MS)),
    };
}

export const videoSessionService = {
    async open(psychologistId: string, appointmentId?: string) {
        if (!appointmentId) return insertSession(db, { psychologistId, appointmentId: null, patientId: null });
        return forAppointment(psychologistId, appointmentId, { reopen: true });
    },

    async link(psychologistId: string, appointmentId: string, onlyPatientId?: string) {
        return forAppointment(psychologistId, appointmentId, { reopen: false, onlyPatientId });
    },

    async getById(psychologistId: string, id: string) {
        const [s] = await db
            .select()
            .from(videoSession)
            .where(
                and(
                    eq(videoSession.id, id),
                    eq(videoSession.psychologistId, psychologistId)
                )
            );
        return s ?? null;
    },

    async end(psychologistId: string, id: string) {
        await db
            .update(videoSession)
            .set({ status: "ended", endedAt: new Date() })
            .where(
                and(
                    eq(videoSession.id, id),
                    eq(videoSession.psychologistId, psychologistId)
                )
            );
        return { success: true };
    },

    async validateToken(patientToken: string) {
        const session = await findByToken(patientToken);
        return session && { ...session, psychologistName: session.psychologistName.split(" ")[0] };
    },

    async canPatientJoin(sessionId: string, patientToken: string) {
        const session = await findByToken(patientToken);
        return session?.id === sessionId && session.status === "pending" && new Date() <= session.expiresAt;
    },
};
