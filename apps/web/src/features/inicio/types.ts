import type { AppointmentStatus } from "@/features/agendamento/types";

export interface HomeSession {
    id: string;
    dayKey: string;
    startTime: string;
    endTime: string;
    patientName: string;
    status: AppointmentStatus;
    clinicId?: string | null;
    patientClinicId?: string | null;
    sessionType?: "online" | "in_person";
}
