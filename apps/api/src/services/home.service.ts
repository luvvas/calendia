import { and, asc, count, eq, gte, isNotNull, lt, lte, ne, notInArray, sql, sum } from "drizzle-orm";
import { db } from "../db";
import { appointment, clinicalRecord, financialTransaction, patient } from "../db/schema";
import { upcomingBirthday } from "../lib/birthdays";
import { decryptField } from "../lib/encryption";
import { billingService } from "./billing.service";
import { featureFlagService } from "./feature-flag.service";

const MAX_UPCOMING = 8;
const MAX_PER_PANEL = 5;
const BIRTHDAY_WINDOW_DAYS = 30;
const DAY_MS = 24 * 60 * 60 * 1000;
const CANCELLED = ["cancelled", "cancelado"];
const CLOSED = [...CANCELLED, "completed", "concluido", "missed"];

function sessionsWhere(psychologistId: string, ...conditions: Parameters<typeof and>) {
    return db
        .select({
            id: appointment.id,
            date: appointment.date,
            startTime: appointment.startTime,
            endTime: appointment.endTime,
            status: appointment.status,
            sessionType: appointment.sessionType,
            patientNome: patient.nome,
        })
        .from(appointment)
        .innerJoin(patient, eq(appointment.patientId, patient.id))
        .where(and(eq(appointment.psychologistId, psychologistId), ...conditions))
        .orderBy(asc(sql`${appointment.date}::date`), asc(appointment.startTime));
}

const withPatientName = <T extends { patientNome: string | null }>(row: T) => ({
    ...row,
    patientNome: decryptField(row.patientNome),
});

async function birthdays(psychologistId: string, today: string) {
    const rows = await db
        .select({ id: patient.id, nome: patient.nome, telefone: patient.telefone, dataNascimento: patient.dataNascimento })
        .from(patient)
        .where(and(eq(patient.psychologistId, psychologistId), isNotNull(patient.dataNascimento)));

    const upcoming = rows
        .flatMap(({ dataNascimento, ...row }) => {
            const birthDate = decryptField(dataNascimento);
            const next = birthDate ? upcomingBirthday(new Date(birthDate), today, BIRTHDAY_WINDOW_DAYS) : null;
            return next ? [{ ...row, ...next }] : [];
        })
        .sort((a, b) => a.daysUntil - b.daysUntil);

    return {
        total: upcoming.length,
        items: upcoming.slice(0, MAX_PER_PANEL).map((row) => ({
            ...row,
            nome: decryptField(row.nome) ?? "",
            telefone: decryptField(row.telefone),
        })),
    };
}

async function openCharges(psychologistId: string) {
    if (!(await featureFlagService.isEnabled("pagamentos", psychologistId))) return [];
    return billingService.receivables(psychologistId);
}

async function pendingPayments(psychologistId: string) {
    const isPending = and(eq(financialTransaction.psychologistId, psychologistId), eq(financialTransaction.status, "pending"));
    const [transactions, [totals], charges] = await Promise.all([
        db
            .select({
                id: financialTransaction.id,
                type: financialTransaction.type,
                description: financialTransaction.description,
                amount: financialTransaction.amount,
                date: financialTransaction.date,
                patientNome: patient.nome,
            })
            .from(financialTransaction)
            .leftJoin(
                patient,
                and(eq(financialTransaction.patientId, patient.id), eq(patient.psychologistId, psychologistId))
            )
            .where(isPending)
            .orderBy(asc(financialTransaction.date))
            .limit(MAX_PER_PANEL),
        db
            .select({
                total: count(),
                toReceive: sql<string>`coalesce(sum(${financialTransaction.amount}) filter (where ${financialTransaction.type} = 'income'), 0)`,
            })
            .from(financialTransaction)
            .where(isPending),
        openCharges(psychologistId),
    ]);
    const items = [
        ...transactions.map((row) => ({
            ...withPatientName(row),
            source: "transaction" as const,
            description: decryptField(row.description) ?? row.description,
            amount: Number(row.amount),
        })),
        ...charges.map((row) => ({
            id: row.patientId,
            source: "charge" as const,
            type: "income" as const,
            patientNome: row.nome,
            amount: row.total,
            date: row.oldestDueDate,
            openCount: row.openCount,
            overdueTotal: row.overdueTotal,
        })),
    ].sort((a, b) => a.date.getTime() - b.date.getTime());

    return {
        total: totals.total + charges.length,
        chargeCount: charges.length,
        sessionsToReceive: charges.reduce((total, row) => total + row.total, 0),
        transactionsToReceive: Number(totals.toReceive),
        items: items.slice(0, MAX_PER_PANEL),
    };
}

async function unsignedRecords(psychologistId: string) {
    const isUnsigned = and(eq(clinicalRecord.psychologistId, psychologistId), ne(clinicalRecord.status, "finalized"));
    const [items, [totals]] = await Promise.all([
        db
            .select({
                id: clinicalRecord.id,
                title: clinicalRecord.title,
                category: clinicalRecord.category,
                patientId: clinicalRecord.patientId,
                dateOfService: clinicalRecord.dateOfService,
                patientNome: patient.nome,
            })
            .from(clinicalRecord)
            .leftJoin(patient, and(eq(clinicalRecord.patientId, patient.id), eq(patient.psychologistId, psychologistId)))
            .where(isUnsigned)
            .orderBy(asc(clinicalRecord.dateOfService))
            .limit(MAX_PER_PANEL),
        db.select({ total: count() }).from(clinicalRecord).where(isUnsigned),
    ]);
    return {
        total: totals.total,
        items: items.map((row) => ({ ...withPatientName(row), title: decryptField(row.title) ?? row.title })),
    };
}

export const homeService = {
    async summary(psychologistId: string, input: { today: string; monthStart: Date; monthEnd: Date }) {
        const today = new Date(`${input.today}T00:00:00Z`);
        const weekStart = new Date(today.getTime() - ((today.getUTCDay() + 6) % 7) * DAY_MS);
        const weekEnd = new Date(weekStart.getTime() + 7 * DAY_MS);

        const [week, upcoming, [patients], [income], nextBirthdays, payments, records, anyAppointment] = await Promise.all([
            sessionsWhere(
                psychologistId,
                gte(appointment.date, weekStart),
                lt(appointment.date, weekEnd),
                notInArray(appointment.status, CANCELLED)
            ),
            sessionsWhere(psychologistId, gte(appointment.date, today), notInArray(appointment.status, CLOSED)).limit(MAX_UPCOMING),
            db.select({ total: count() }).from(patient).where(eq(patient.psychologistId, psychologistId)),
            db
                .select({ total: sum(financialTransaction.amount) })
                .from(financialTransaction)
                .where(
                    and(
                        eq(financialTransaction.psychologistId, psychologistId),
                        eq(financialTransaction.type, "income"),
                        gte(financialTransaction.date, input.monthStart),
                        lte(financialTransaction.date, input.monthEnd)
                    )
                ),
            birthdays(psychologistId, input.today),
            pendingPayments(psychologistId),
            unsignedRecords(psychologistId),
            db.select({ id: appointment.id }).from(appointment).where(eq(appointment.psychologistId, psychologistId)).limit(1),
        ]);

        return {
            week: week.map(withPatientName),
            upcoming: upcoming.map(withPatientName),
            patientCount: patients.total,
            hasAppointments: anyAppointment.length > 0,
            monthIncome: Number(income.total ?? 0),
            birthdays: nextBirthdays,
            pendingPayments: payments,
            unsignedRecords: records,
        };
    },
};
