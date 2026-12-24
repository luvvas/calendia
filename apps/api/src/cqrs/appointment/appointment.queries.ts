import { and, asc, eq, gte, inArray, isNotNull, lt, max, ne, or, type SQL } from "drizzle-orm";
import { db } from "../../db";
import { appointment, clinicRoom, patient, psychologistClinic, user } from "../../db/schema";
import { decryptField } from "../../lib/encryption";
import { decryptPatientSummary } from "../patient/patient.queries";

export interface AppointmentPeriod {
    from: Date;
    to: Date;
}

function inPeriod(period?: AppointmentPeriod) {
    return period ? and(gte(appointment.date, period.from), lt(appointment.date, period.to)) : undefined;
}

async function selectOwn(psychologistId: string, condition?: SQL) {
    const rows = await db
        .select({
            id: appointment.id,
            psychologistId: appointment.psychologistId,
            patientId: appointment.patientId,
            date: appointment.date,
            startTime: appointment.startTime,
            endTime: appointment.endTime,
            status: appointment.status,
            sessionType: appointment.sessionType,
            type: appointment.type,
            isRecurring: appointment.isRecurring,
            seriesId: appointment.seriesId,
            clinicId: appointment.clinicId,
            roomId: appointment.roomId,
            roomName: clinicRoom.name,
            notes: appointment.notes,
            meetingUrl: appointment.meetingUrl,
            reminderEnabled: appointment.reminderEnabled,
            reminderMinutesBefore: appointment.reminderMinutesBefore,
            reminderSentAt: appointment.reminderSentAt,
            createdAt: appointment.createdAt,
            updatedAt: appointment.updatedAt,
            patient: {
                id: patient.id,
                nome: patient.nome,
                email: patient.email,
                telefone: patient.telefone,
            },
            psychologist: {
                id: user.id,
                name: user.name,
                email: user.email,
            },
        })
        .from(appointment)
        .innerJoin(patient, eq(appointment.patientId, patient.id))
        .innerJoin(user, eq(appointment.psychologistId, user.id))
        .leftJoin(clinicRoom, eq(appointment.roomId, clinicRoom.id))
        .where(and(eq(appointment.psychologistId, psychologistId), condition));

    return rows.map((r) => ({
        ...r,
        isOwn: true as const,
        notes: decryptField(r.notes),
        patient: decryptPatientSummary(r.patient),
    }));
}

export const appointmentQueries = {
    async list(psychologistId: string, period?: AppointmentPeriod) {
        const psychologistClinics = await db
            .select({ clinicId: psychologistClinic.clinicId })
            .from(psychologistClinic)
            .where(and(eq(psychologistClinic.psychologistId, psychologistId), eq(psychologistClinic.status, "active")));

        const clinicIds = psychologistClinics.map((c) => c.clinicId);

        const ownAppointments = await selectOwn(psychologistId, inPeriod(period));

        if (clinicIds.length === 0) {
            return ownAppointments;
        }

        const sharedRows = await db
            .select({
                id: appointment.id,
                psychologistId: appointment.psychologistId,
                date: appointment.date,
                startTime: appointment.startTime,
                endTime: appointment.endTime,
                status: appointment.status,
                sessionType: appointment.sessionType,
                type: appointment.type,
                isRecurring: appointment.isRecurring,
                clinicId: appointment.clinicId,
                roomId: appointment.roomId,
                roomName: clinicRoom.name,
                createdAt: appointment.createdAt,
                updatedAt: appointment.updatedAt,
                psychologist: {
                    id: user.id,
                    name: user.name,
                    email: user.email,
                },
            })
            .from(appointment)
            .innerJoin(user, eq(appointment.psychologistId, user.id))
            .leftJoin(clinicRoom, eq(appointment.roomId, clinicRoom.id))
            .where(
                and(
                    inArray(appointment.clinicId, clinicIds),
                    isNotNull(appointment.roomId),
                    ne(appointment.psychologistId, psychologistId),
                    inPeriod(period)
                )
            );

        const sharedAppointments = sharedRows.map((r) => ({
            ...r,
            patientId: null,
            seriesId: null,
            isOwn: false as const,
            notes: null,
            meetingUrl: null,
            patient: null,
            reminderEnabled: false,
            reminderMinutesBefore: null,
            reminderSentAt: null,
        }));

        return [...ownAppointments, ...sharedAppointments];
    },

    async getOwn(psychologistId: string, id: string) {
        const [row] = await selectOwn(psychologistId, eq(appointment.id, id));
        return row ?? null;
    },

    async seriesMembers(psychologistId: string, seriesId: string) {
        return db
            .select({ id: appointment.id, date: appointment.date, status: appointment.status, seriesId: appointment.seriesId })
            .from(appointment)
            .where(and(eq(appointment.psychologistId, psychologistId), eq(appointment.seriesId, seriesId)))
            .orderBy(asc(appointment.date));
    },

    async lastOfSeriesEnding(psychologistId: string, period: AppointmentPeriod) {
        const series = await db
            .select({ seriesId: appointment.seriesId, lastDate: max(appointment.date) })
            .from(appointment)
            .where(and(eq(appointment.psychologistId, psychologistId), isNotNull(appointment.seriesId)))
            .groupBy(appointment.seriesId);
        const ending = series.filter((s) => s.lastDate && s.lastDate >= period.from && s.lastDate < period.to);
        if (ending.length === 0) return [];
        return selectOwn(
            psychologistId,
            or(...ending.map((s) => and(eq(appointment.seriesId, s.seriesId!), eq(appointment.date, s.lastDate!))))
        );
    },
};

