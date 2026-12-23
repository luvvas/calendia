import { and, asc, eq, gte } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { db } from "../db";
import { appointment } from "../db/schema";
import { t } from "../i18n";

export interface SeriesSession {
    id: string;
    date: Date;
    startTime: string;
    endTime: string;
    status: string;
    seriesId: string | null;
}

const sessionColumns = {
    id: appointment.id,
    date: appointment.date,
    startTime: appointment.startTime,
    endTime: appointment.endTime,
    status: appointment.status,
    seriesId: appointment.seriesId,
};

export const appointmentSeriesService = {
    async assertSeriesOwnership(psychologistId: string, seriesId: string): Promise<void> {
        const [row] = await db
            .select({ id: appointment.id })
            .from(appointment)
            .where(and(eq(appointment.psychologistId, psychologistId), eq(appointment.seriesId, seriesId)))
            .limit(1);
        if (!row) {
            throw new TRPCError({ code: "NOT_FOUND", message: t("notFound.series") });
        }
    },

    async sessionsFrom(psychologistId: string, appointmentId: string): Promise<SeriesSession[]> {
        const [current] = await db
            .select(sessionColumns)
            .from(appointment)
            .where(and(eq(appointment.id, appointmentId), eq(appointment.psychologistId, psychologistId)))
            .limit(1);
        if (!current) {
            throw new TRPCError({ code: "NOT_FOUND", message: t("notFound.appointment") });
        }
        if (!current.seriesId) return [current];

        const later = await db
            .select(sessionColumns)
            .from(appointment)
            .where(
                and(
                    eq(appointment.psychologistId, psychologistId),
                    eq(appointment.seriesId, current.seriesId),
                    gte(appointment.date, current.date)
                )
            )
            .orderBy(asc(appointment.date));

        return [current, ...later.filter((s) => s.id !== current.id)];
    },
};
