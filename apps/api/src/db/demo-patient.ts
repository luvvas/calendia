import { and, eq, ne } from "drizzle-orm";
import { appointmentCommands } from "../cqrs/appointment/appointment.commands";
import { patientCommands } from "../cqrs/patient/patient.commands";
import { patientQueries } from "../cqrs/patient/patient.queries";
import { encryptField } from "../lib/encryption";
import type { WorkSchedule } from "../lib/work-schedule";
import { billingService } from "../services/billing.service";
import { attendanceStatement, contractFor, DEMO_SESSIONS, TEMPLATES, type DemoSession } from "./demo-clinical";
import { insertDemoDocuments } from "./demo-documents";
import { db } from "./index";
import { appointment, charge, clinicalRecord, user } from "./schema";

export const DEMO_PATIENT = "Marina Exemplo";

const UPCOMING_WEEKS = 4;
const CANDIDATE_STARTS = ["10:00", "11:00", "15:00", "17:00", "08:00", "13:00", "16:00", "18:00", "09:00", "14:00"];

const addDays = (date: Date, days: number) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);

const endOf = (start: string) => start.replace(":00", ":50");

export const birthDateFor = (firstSession: Date) => new Date(firstSession.getFullYear() - 34, firstSession.getMonth() - 5, 12);

export type PlannedSession = Omit<DemoSession, "status"> & { date: Date; status: "completed" | "cancelled" | "confirmed" };

export function planDemoSessions(now: Date): PlannedSession[] {
    let next = addDays(now, 1);
    while (next.getDay() === 0 || next.getDay() === 6) next = addDays(next, 1);
    return [
        ...DEMO_SESSIONS.map((session) => ({ ...session, date: addDays(next, -7 * session.weeksAgo) })),
        ...Array.from({ length: UPCOMING_WEEKS }, (_, week) => ({
            weeksAgo: -week,
            status: "confirmed" as const,
            date: addDays(next, 7 * week),
        })),
    ];
}

export type BusySlot = { date: Date; startTime: string; endTime: string };

export function pickStarts(dates: Date[], busy: BusySlot[], schedule: WorkSchedule | null): string[] {
    const fits = (date: Date, start: string) =>
        !schedule || schedule.days[date.getDay()].some((shift) => shift.start <= start && endOf(start) <= shift.end);
    const isFree = (date: Date, start: string) =>
        fits(date, start) &&
        !busy.some(
            (slot) => slot.date.toDateString() === date.toDateString() && slot.startTime < endOf(start) && start < slot.endTime
        );
    const common = CANDIDATE_STARTS.find((start) => dates.every((date) => isFree(date, start)));
    return dates.map(
        (date) => common ?? CANDIDATE_STARTS.find((start) => isFree(date, start)) ?? CANDIDATE_STARTS.find((start) => fits(date, start)) ?? CANDIDATE_STARTS[0]
    );
}

async function hasSessions(psychologistId: string, patientId: string) {
    const [session] = await db
        .select({ id: appointment.id })
        .from(appointment)
        .where(and(eq(appointment.psychologistId, psychologistId), eq(appointment.patientId, patientId)))
        .limit(1);
    return !!session;
}

export async function ensureDemoHistory(psychologistId: string, seededPatientId: string | undefined, now: Date): Promise<string> {
    const existing = (await patientQueries.list(psychologistId)).find(({ id, nome }) =>
        seededPatientId ? id === seededPatientId : nome === DEMO_PATIENT
    );
    if (existing && (await hasSessions(psychologistId, existing.id))) return existing.id;

    const sessions = planDemoSessions(now);
    const firstDate = sessions[0].date;
    const details = {
        email: "marina@example.com",
        telefone: "(11) 90000-0000",
        dataNascimento: birthDateFor(firstDate),
        cidade: "São Paulo",
        uf: "SP",
        profissao: "Analista de projetos",
        contatoEmergencia: "Paulo Exemplo (irmão), (11) 90000-0001",
        valorSessao: "180",
        modeloCobranca: "sessao_avulsa",
        formaPagamento: "pix",
        servicoContratadoTipo: "presencial",
        origemContato: "indicacao",
        dataInicioAcompanhamento: firstDate,
    };
    let patientId = existing?.id;
    if (existing) {
        await patientCommands.update({ ...details, id: existing.id, psychologistId, nome: existing.nome });
    } else {
        patientId = await patientCommands.create({ ...details, psychologistId, nome: DEMO_PATIENT });
    }
    await createHistory(psychologistId, patientId!, sessions);
    return patientId!;
}

async function createHistory(psychologistId: string, patientId: string, sessions: PlannedSession[]) {
    const [owner] = await db.select({ workSchedule: user.workSchedule }).from(user).where(eq(user.id, psychologistId));
    const busy = await db
        .select({ date: appointment.date, startTime: appointment.startTime, endTime: appointment.endTime })
        .from(appointment)
        .where(and(eq(appointment.psychologistId, psychologistId), ne(appointment.status, "cancelled")));
    const starts = pickStarts(sessions.map(({ date }) => date), busy, owner?.workSchedule ?? null);

    const seriesId = crypto.randomUUID();
    for (const [index, { date, status, weeksAgo, record }] of sessions.entries()) {
        const appointmentId = await appointmentCommands.schedule({
            psychologistId,
            patientId,
            date,
            startTime: starts[index],
            endTime: endOf(starts[index]),
            status,
            sessionType: "in_person",
            type: "individual",
            isRecurring: true,
            seriesId,
        });
        if (status !== "completed") continue;

        const isLatest = weeksAgo === 1;
        if (record) {
            await db.insert(clinicalRecord).values({
                id: crypto.randomUUID(),
                psychologistId,
                patientId,
                appointmentId,
                title: encryptField(record.title) ?? record.title,
                category: "evolucao",
                textContent: encryptField(record.text),
                dateOfService: date,
                status: isLatest ? "draft" : "finalized",
                lockedAt: isLatest ? null : date,
            });
        }

        await billingService.syncChargeForAppointment({ id: appointmentId, psychologistId, patientId, date, billable: true });
        if (isLatest) continue;
        const [{ id: chargeId }] = await db
            .select({ id: charge.id })
            .from(charge)
            .where(and(eq(charge.appointmentId, appointmentId), eq(charge.psychologistId, psychologistId)));
        await billingService.registerPayment(psychologistId, {
            patientId,
            chargeIds: [chargeId],
            paidAt: addDays(date, 1),
            method: "pix",
        });
    }

    await insertDemoDocuments(psychologistId, [
        { demo: contractFor(DEMO_PATIENT), patientId, createdAt: sessions[0].date },
        { demo: TEMPLATES[3], patientId, createdAt: sessions[4].date },
        { demo: attendanceStatement(DEMO_PATIENT), patientId, createdAt: sessions[5].date },
    ]);
}
