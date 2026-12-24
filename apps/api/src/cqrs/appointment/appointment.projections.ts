import { eq } from "drizzle-orm";
import { db } from "../../db";
import { appointment } from "../../db/schema";
import { eventBus } from "../../lib/cqrs";
import type { DomainEvent } from "../../lib/cqrs";
import { encryptField } from "../../lib/encryption";
import { billingService } from "../../services/billing.service";

export const appointmentProjections = {
    init() {
        eventBus.subscribe("APPOINTMENT_SCHEDULED", this.handleAppointmentScheduled);
        eventBus.subscribe("APPOINTMENT_RESCHEDULED", this.handleAppointmentRescheduled);
        eventBus.subscribe("APPOINTMENT_STATUS_CHANGED", this.handleAppointmentStatusChanged);
        eventBus.subscribe("APPOINTMENT_CANCELLED", this.handleAppointmentCancelled);
        eventBus.subscribe("APPOINTMENT_REMINDER_SENT", this.handleAppointmentReminderSent);
        console.log("📈 Appointment Projections subscribed to EventBus");
    },

    async handleAppointmentScheduled(event: DomainEvent): Promise<void> {
        const { id, psychologistId, patientId, date, startTime, endTime, status, sessionType, type, isRecurring, notes, meetingUrl, googleEventId } = event.data;

        const { reminderEnabled, reminderMinutesBefore, clinicId, roomId, seriesId } = event.data;
        const billable = event.data.billable ?? status === "completed";

        await db.insert(appointment).values({
            id,
            psychologistId,
            patientId,
            date: new Date(date),
            startTime,
            endTime,
            status,
            billable,
            sessionType,
            type,
            isRecurring,
            seriesId: seriesId ?? null,
            notes: encryptField(notes ?? null),
            meetingUrl: meetingUrl ?? null,
            googleEventId: googleEventId ?? null,
            clinicId: clinicId ?? null,
            roomId: roomId ?? null,
            reminderEnabled: reminderEnabled ?? false,
            reminderMinutesBefore: reminderMinutesBefore ?? null,
            createdAt: event.createdAt ?? new Date(),
            updatedAt: event.createdAt ?? new Date(),
        }).onConflictDoNothing();

        await billingService.syncChargeForAppointment({ id, psychologistId, patientId, date: new Date(date), billable });

        console.log(`📈 Read Model Projected: Appointment Scheduled -> (${id})`);
    },

    async handleAppointmentRescheduled(event: DomainEvent): Promise<void> {
        const { patientId, date, startTime, endTime, status, sessionType, type, isRecurring, notes, meetingUrl, googleEventId } = event.data;
        const id = event.aggregateId;

        const { reminderEnabled, reminderMinutesBefore, clinicId, roomId, resetReminder } = event.data;
        const billable = event.data.billable ?? status === "completed";

        await db
            .update(appointment)
            .set({
                patientId,
                date: new Date(date),
                startTime,
                endTime,
                status,
                billable,
                sessionType,
                type,
                ...(isRecurring === undefined ? {} : { isRecurring }),
                notes: encryptField(notes ?? null),
                meetingUrl: meetingUrl ?? null,
                ...(googleEventId ? { googleEventId } : {}),
                clinicId: clinicId ?? null,
                roomId: roomId ?? null,
                reminderEnabled: reminderEnabled ?? false,
                reminderMinutesBefore: reminderMinutesBefore ?? null,
                ...(resetReminder ? { reminderSentAt: null } : {}),
                updatedAt: event.createdAt ?? new Date(),
            })
            .where(eq(appointment.id, id));

        const [row] = await db
            .select({ psychologistId: appointment.psychologistId })
            .from(appointment)
            .where(eq(appointment.id, id))
            .limit(1);
        if (row) {
            await billingService.syncChargeForAppointment({
                id,
                psychologistId: row.psychologistId,
                patientId,
                date: new Date(date),
                billable,
            });
        }

        console.log(`📈 Read Model Projected: Appointment Rescheduled -> (${id})`);
    },

    async handleAppointmentStatusChanged(event: DomainEvent): Promise<void> {
        const [row] = await db
            .update(appointment)
            .set({
                status: event.data.status,
                billable: event.data.billable,
                updatedAt: event.createdAt ?? new Date(),
            })
            .where(eq(appointment.id, event.aggregateId))
            .returning();
        if (row) await billingService.syncChargeForAppointment(row);

        console.log(`📈 Read Model Projected: Appointment Status Changed -> (${event.aggregateId})`);
    },

    async handleAppointmentReminderSent(event: DomainEvent): Promise<void> {
        await db
            .update(appointment)
            .set({ reminderSentAt: new Date(event.data.sentAt) })
            .where(eq(appointment.id, event.aggregateId));
    },

    async handleAppointmentCancelled(event: DomainEvent): Promise<void> {
        const id = event.aggregateId;

        await billingService.removeOpenChargeForAppointment(id);
        await db.delete(appointment).where(eq(appointment.id, id));

        console.log(`📈 Read Model Projected: Appointment Deleted -> (${id})`);
    },
};
