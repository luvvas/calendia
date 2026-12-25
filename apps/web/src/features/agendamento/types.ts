export type AppointmentStatus = "confirmado" | "pendente" | "cancelado" | "concluido" | "faltou";

export type ApiAppointmentStatus = "pending" | "confirmed" | "cancelled" | "completed" | "missed";

export const OUTCOMES = ["concluido", "faltou", "cancelado"] as const satisfies readonly AppointmentStatus[];

export type Outcome = (typeof OUTCOMES)[number];

export const CARD_STATUSES = [...OUTCOMES, "confirmado"] as const satisfies readonly AppointmentStatus[];

export type CardStatus = (typeof CARD_STATUSES)[number];

export const STATUS_FROM_API: Record<string, AppointmentStatus> = {
    confirmed: "confirmado",
    confirmado: "confirmado",
    pending: "pendente",
    pendente: "pendente",
    cancelled: "cancelado",
    cancelado: "cancelado",
    completed: "concluido",
    concluido: "concluido",
    missed: "faltou",
};

export const STATUS_TO_API: Record<AppointmentStatus, ApiAppointmentStatus> = {
    confirmado: "confirmed",
    pendente: "pending",
    cancelado: "cancelled",
    concluido: "completed",
    faltou: "missed",
};

export interface Patient {
    id: string;
    name: string;
    email: string;
    phone: string;
    initials: string;
}

export interface Psychologist {
    id: string;
    name: string;
    email: string;
}

export interface Appointment {
    id: string;
    patient: Patient;
    psychologist?: Psychologist;
    psychologistId?: string;
    isMine: boolean;
    date: Date;
    startTime: string;
    endTime: string;
    status: AppointmentStatus;
    type: "individual" | "casal" | "infantil" | "avaliacao";
    notes?: string;
    meetingUrl?: string;
    isRecurring?: boolean;
    seriesId?: string | null;
    sessionType?: "online" | "in_person";
    clinicId?: string | null;
    roomId?: string | null;
    roomName?: string | null;
    reminderEnabled?: boolean;
    reminderMinutesBefore?: number | null;
    reminderSentAt?: Date | string | null;
}

export const APPOINTMENT_TYPE_LABEL_KEYS = {
    individual: "type.individual",
    casal: "type.couple",
    infantil: "type.child",
    avaliacao: "type.assessment",
} as const satisfies Record<Appointment["type"], string>;
