import { cqrsEventStore, eventBus } from "../../lib/cqrs";
import { AppointmentAggregate, type AppointmentStatus } from "./appointment.aggregate";
import { TRPCError } from "@trpc/server";
import { t } from "../../i18n";

const notFound = () => new TRPCError({ code: "NOT_FOUND", message: t("notFound.appointment") });

export interface ScheduleAppointmentCommand {
    psychologistId: string;
    patientId: string;
    date: Date;
    startTime: string;
    endTime: string;
    status: string;
    sessionType: string;
    type: string;
    isRecurring: boolean;
    seriesId?: string | null;
    notes?: string;
    meetingUrl?: string;
    googleEventId?: string;
    clinicId?: string | null;
    roomId?: string | null;
    reminderEnabled?: boolean;
    reminderMinutesBefore?: number;
}

export interface RescheduleAppointmentCommand {
    id: string;
    psychologistId: string;
    patientId: string;
    date: Date;
    startTime: string;
    endTime: string;
    status: string;
    sessionType: string;
    type: string;
    isRecurring?: boolean;
    notes?: string;
    meetingUrl?: string;
    googleEventId?: string;
    clinicId?: string | null;
    roomId?: string | null;
    reminderEnabled?: boolean;
    reminderMinutesBefore?: number;
}

export interface SeriesSessionChange {
    patientId: string;
    date: Date;
    startTime: string;
    endTime: string;
    sessionType: string;
    type: string;
    meetingUrl?: string;
    clinicId: string | null;
    roomId: string | null;
    reminderEnabled?: boolean;
    reminderMinutesBefore?: number;
}

export interface RescheduleSeriesCommand {
    current: RescheduleAppointmentCommand;
    following: { id: string; change: SeriesSessionChange }[];
}

export interface CancelManyCommand {
    ids: string[];
    psychologistId: string;
}

interface Loaded {
    aggregate: AppointmentAggregate;
    expectedVersion: number;
}

export interface ReminderSlot {
    id: string;
    patientId: string;
    date: Date;
    startTime: string;
}

export interface MarkReminderSentCommand extends ReminderSlot {
    sentAt: Date;
}

async function loadAggregate(id: string): Promise<AppointmentAggregate> {
    const history = await cqrsEventStore.getEvents(id);
    if (history.length === 0) {
        throw notFound();
    }
    const aggregate = new AppointmentAggregate();
    aggregate.loadFromHistory(history);
    return aggregate;
}

async function loadOwned(id: string, psychologistId: string): Promise<Loaded> {
    const aggregate = await loadAggregate(id);
    if (aggregate.state.psychologistId !== psychologistId) {
        throw notFound();
    }
    return { aggregate, expectedVersion: aggregate.version };
}

function newScheduled(command: ScheduleAppointmentCommand): Loaded {
    const aggregate = new AppointmentAggregate();
    aggregate.schedule({
        id: crypto.randomUUID(),
        psychologistId: command.psychologistId,
        patientId: command.patientId,
        date: command.date,
        startTime: command.startTime,
        endTime: command.endTime,
        status: command.status,
        sessionType: command.sessionType,
        type: command.type,
        isRecurring: command.isRecurring,
        seriesId: command.seriesId ?? null,
        notes: command.notes,
        meetingUrl: command.meetingUrl,
        googleEventId: command.googleEventId,
        clinicId: command.clinicId ?? null,
        roomId: command.roomId ?? null,
        reminderEnabled: command.reminderEnabled,
        reminderMinutesBefore: command.reminderMinutesBefore,
    });
    return { aggregate, expectedVersion: 0 };
}

function rescheduleWith(aggregate: AppointmentAggregate, command: RescheduleAppointmentCommand): void {
    aggregate.reschedule({
        patientId: command.patientId,
        date: command.date,
        startTime: command.startTime,
        endTime: command.endTime,
        status: command.status,
        sessionType: command.sessionType,
        type: command.type,
        isRecurring: command.isRecurring,
        notes: command.notes,
        meetingUrl: command.meetingUrl,
        googleEventId: command.googleEventId,
        clinicId: command.clinicId ?? null,
        roomId: command.roomId ?? null,
        reminderEnabled: command.reminderEnabled,
        reminderMinutesBefore: command.reminderMinutesBefore,
    });
}

async function commit(loaded: Loaded[]): Promise<void> {
    await cqrsEventStore.saveMany(
        loaded.map(({ aggregate, expectedVersion }) => ({
            aggregateId: aggregate.id,
            expectedVersion,
            events: aggregate.uncommittedEvents,
        }))
    );
    for (const { aggregate } of loaded) {
        await eventBus.publishAll(aggregate.uncommittedEvents);
        aggregate.clearUncommittedEvents();
    }
}

export interface ChangeAppointmentStatusCommand {
    id: string;
    psychologistId: string;
    status: AppointmentStatus;
    chargeMissed?: boolean;
}

export interface CancelAppointmentCommand {
    id: string;
    psychologistId: string;
}

export const appointmentCommands = {
    async schedule(command: ScheduleAppointmentCommand): Promise<string> {
        const scheduled = newScheduled(command);
        await commit([scheduled]);
        return scheduled.aggregate.id;
    },

    async scheduleSeries(commands: ScheduleAppointmentCommand[]): Promise<string[]> {
        const scheduled = commands.map(newScheduled);
        await commit(scheduled);
        return scheduled.map((s) => s.aggregate.id);
    },

    async reschedule(command: RescheduleAppointmentCommand): Promise<void> {
        const loaded = await loadOwned(command.id, command.psychologistId);
        rescheduleWith(loaded.aggregate, command);
        await commit([loaded]);
    },

    async rescheduleSeries(command: RescheduleSeriesCommand): Promise<void> {
        const { psychologistId } = command.current;
        const current = await loadOwned(command.current.id, psychologistId);
        rescheduleWith(current.aggregate, command.current);

        const following: Loaded[] = [];
        for (const { id, change } of command.following) {
            const loaded = await loadOwned(id, psychologistId);
            const { state } = loaded.aggregate;
            loaded.aggregate.reschedule({ ...change, status: state.status, notes: state.notes ?? undefined });
            following.push(loaded);
        }

        await commit([current, ...following]);
    },

    async changeStatus(command: ChangeAppointmentStatusCommand): Promise<void> {
        const loaded = await loadOwned(command.id, command.psychologistId);
        loaded.aggregate.changeStatus(command);
        await commit([loaded]);
    },

    async assertReminderSendable(slot: ReminderSlot): Promise<void> {
        const aggregate = await loadAggregate(slot.id);
        aggregate.assertReminderSendable({ patientId: slot.patientId, date: slot.date, startTime: slot.startTime });
    },

    async markReminderSent(command: MarkReminderSentCommand): Promise<void> {
        const aggregate = await loadAggregate(command.id);
        const expectedVersion = aggregate.version;
        aggregate.markReminderSent({
            sentAt: command.sentAt,
            patientId: command.patientId,
            date: command.date,
            startTime: command.startTime,
        });
        await commit([{ aggregate, expectedVersion }]);
    },

    async cancel(command: CancelAppointmentCommand): Promise<void> {
        await this.cancelMany({ ids: [command.id], psychologistId: command.psychologistId });
    },

    async cancelMany(command: CancelManyCommand): Promise<void> {
        const loaded: Loaded[] = [];
        for (const id of command.ids) {
            const owned = await loadOwned(id, command.psychologistId);
            owned.aggregate.cancel();
            loaded.push(owned);
        }
        await commit(loaded);
    },
};
