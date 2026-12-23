import { TRPCError } from "@trpc/server";
import { and, eq } from "drizzle-orm";
import { db } from "../db";
import { appointment, clinicRoom, patient, psychologistClinic } from "../db/schema";
import { t } from "../i18n";

export async function assertPatientOwnership(patientId: string, psychologistId: string) {
    const [row] = await db
        .select({ id: patient.id })
        .from(patient)
        .where(and(eq(patient.id, patientId), eq(patient.psychologistId, psychologistId)))
        .limit(1);
    if (!row) {
        throw new TRPCError({ code: "FORBIDDEN", message: t("notFound.patient") });
    }
}

export async function assertAppointmentOwnership(appointmentId: string, psychologistId: string) {
    const [row] = await db
        .select({ id: appointment.id })
        .from(appointment)
        .where(and(eq(appointment.id, appointmentId), eq(appointment.psychologistId, psychologistId)))
        .limit(1);
    if (!row) {
        throw new TRPCError({ code: "FORBIDDEN", message: t("notFound.appointment") });
    }
}

export async function assertRoomAccess(roomId: string, psychologistId: string) {
    const [row] = await db
        .select({ id: clinicRoom.id, clinicId: clinicRoom.clinicId, name: clinicRoom.name })
        .from(clinicRoom)
        .innerJoin(
            psychologistClinic,
            and(
                eq(psychologistClinic.clinicId, clinicRoom.clinicId),
                eq(psychologistClinic.psychologistId, psychologistId),
                eq(psychologistClinic.status, "active")
            )
        )
        .where(and(eq(clinicRoom.id, roomId), eq(clinicRoom.active, true)))
        .limit(1);
    if (!row) {
        throw new TRPCError({ code: "FORBIDDEN", message: t("notFound.room") });
    }
    return row;
}

export async function assertClinicMembership(clinicId: string, psychologistId: string) {
    const [row] = await db
        .select({ id: psychologistClinic.id })
        .from(psychologistClinic)
        .where(
            and(
                eq(psychologistClinic.clinicId, clinicId),
                eq(psychologistClinic.psychologistId, psychologistId),
                eq(psychologistClinic.status, "active")
            )
        )
        .limit(1);
    if (!row) {
        throw new TRPCError({ code: "FORBIDDEN", message: t("notFound.clinic") });
    }
}
