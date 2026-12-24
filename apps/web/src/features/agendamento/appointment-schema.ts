import type { TFunction } from "i18next";
import * as z from "zod/v3";
import { TIME_24H_REGEX } from "@/components/time-input";
import { isHttpUrl } from "@/utils/safe-url";
import { DEFAULT_REMINDER_MINUTES } from "@/lib/reminder";
import { dayDiff, DEFAULT_SERIES_WEEKS, MAX_SERIES_WEEKS } from "./lib/series";

export const NO_CLINIC = "none";
export const ANY_ROOM = "any";

export interface SelectOption {
    value: string;
    label: string;
}

export const TYPE_OPTIONS = [
    { value: "individual", labelKey: "type.individual" },
    { value: "casal", labelKey: "type.couple" },
    { value: "infantil", labelKey: "type.child" },
    { value: "avaliacao", labelKey: "type.assessment" },
] as const;

export const SESSION_TYPE_OPTIONS = [
    { value: "online", labelKey: "sessionType.online" },
    { value: "in_person", labelKey: "sessionType.inPerson" },
] as const;

export const STATUS_OPTIONS = [
    { value: "pending", labelKey: "status.pending" },
    { value: "confirmed", labelKey: "status.confirmed" },
    { value: "cancelled", labelKey: "status.cancelled" },
    { value: "completed", labelKey: "status.completed" },
    { value: "missed", labelKey: "status.missed" },
] as const;

export const createAppointmentSchema = (t: TFunction<"agendamento">) => z.object({
    patientId: z.string().min(1, t("validation.patient")),
    date: z.date({ required_error: t("validation.date") }),
    startTime: z
        .string()
        .min(1, t("validation.startTime"))
        .regex(TIME_24H_REGEX, t("validation.timeFormat")),
    endTime: z
        .string()
        .min(1, t("validation.endTime"))
        .regex(TIME_24H_REGEX, t("validation.timeFormat")),
    status: z.enum(["pending", "confirmed", "cancelled", "completed", "missed"]),
    sessionType: z.enum(["online", "in_person"]),
    type: z.enum(["individual", "casal", "infantil", "avaliacao"]),
    repeat: z.boolean(),
    repeatMode: z.enum(["count", "until"]),
    repeatCount: z.number().or(z.nan()),
    repeatUntil: z.date().optional(),
    notes: z.string().optional(),
    meetingUrl: z
        .string()
        .optional()
        .refine((v) => !v || isHttpUrl(v), t("validation.meetingUrl")),
    reminderEnabled: z.boolean(),
    reminderMinutesBefore: z.number().int().positive().optional(),
    clinicId: z.string(),
    roomId: z.string(),
}).refine((v) => !TIME_24H_REGEX.test(v.startTime) || !TIME_24H_REGEX.test(v.endTime) || v.startTime < v.endTime, {
    message: t("validation.endAfterStart"),
    path: ["endTime"],
}).refine(
    (v) =>
        !v.repeat ||
        v.repeatMode !== "count" ||
        (Number.isInteger(v.repeatCount) && v.repeatCount >= 1 && v.repeatCount <= MAX_SERIES_WEEKS),
    { message: t("validation.repeatCount", { max: MAX_SERIES_WEEKS }), path: ["repeatCount"] }
).refine((v) => !v.repeat || v.repeatMode !== "until" || (!!v.repeatUntil && v.repeatUntil >= v.date), {
    message: t("validation.repeatUntil"),
    path: ["repeatUntil"],
}).refine(
    (v) => !v.repeat || v.repeatMode !== "until" || !v.repeatUntil || dayDiff(v.date, v.repeatUntil) < MAX_SERIES_WEEKS * 7,
    { message: t("validation.seriesTooLong", { max: MAX_SERIES_WEEKS }), path: ["repeatUntil"] }
);

export type AppointmentFormValues = z.infer<ReturnType<typeof createAppointmentSchema>> & {
    allowScheduleConflicts?: boolean;
};

export type AppointmentFormInitialData = Omit<Partial<AppointmentFormValues>, "clinicId" | "roomId"> & {
    id?: string;
    seriesId?: string | null;
    psychologistId?: string;
    isMine?: boolean;
    clinicId?: string | null;
    roomId?: string | null;
    reminderSentAt?: Date | string | null;
};

export interface ReminderDefaults {
    enabled: boolean;
    minutesBefore: number;
}

export function toFormDefaultValues(
    initialData: AppointmentFormInitialData | undefined,
    defaultTimes: { startTime: string; endTime: string },
    reminderDefaults?: ReminderDefaults
): AppointmentFormValues {
    const isNew = !initialData?.id;
    return {
        patientId: initialData?.patientId || "",
        date: initialData?.date ? new Date(initialData.date) : new Date(),
        startTime: initialData?.startTime || defaultTimes.startTime,
        endTime: initialData?.endTime || defaultTimes.endTime,
        status: initialData?.status || "pending",
        sessionType: initialData?.sessionType || "online",
        type: initialData?.type || "individual",
        repeat: false,
        repeatMode: "count",
        repeatCount: DEFAULT_SERIES_WEEKS,
        repeatUntil: undefined,
        notes: initialData?.notes || "",
        meetingUrl: initialData?.meetingUrl || "",
        reminderEnabled: initialData?.reminderEnabled ?? (isNew ? reminderDefaults?.enabled ?? false : false),
        reminderMinutesBefore:
            initialData?.reminderMinutesBefore ?? reminderDefaults?.minutesBefore ?? DEFAULT_REMINDER_MINUTES,
        clinicId: initialData?.clinicId || NO_CLINIC,
        roomId: initialData?.roomId || ANY_ROOM,
    };
}
