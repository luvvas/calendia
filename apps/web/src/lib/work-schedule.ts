import { i18n } from "@/i18n";
import { TIME_24H_REGEX } from "@/components/time-input";

export type WorkShift = { start: string; end: string };

export interface WorkSchedule {
    sessionMinutes: number;
    bufferMinutes: number;
    days: WorkShift[][];
}

export const WEEK_ORDER = [
    { day: 1, labelKey: "weekdays.monday" },
    { day: 2, labelKey: "weekdays.tuesday" },
    { day: 3, labelKey: "weekdays.wednesday" },
    { day: 4, labelKey: "weekdays.thursday" },
    { day: 5, labelKey: "weekdays.friday" },
    { day: 6, labelKey: "weekdays.saturday" },
    { day: 0, labelKey: "weekdays.sunday" },
] as const satisfies { day: number; labelKey: string }[];

export const WEEKDAYS = [1, 2, 3, 4, 5];

const toMinutes = (hhmm: string) => {
    const [h, m] = hhmm.split(":").map(Number);
    return h * 60 + m;
};
const toHHMM = (total: number) =>
    `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;

export function nextShift(shifts: WorkShift[]): WorkShift {
    const last = shifts[shifts.length - 1];
    const lastEnd = last && TIME_24H_REGEX.test(last.end) ? toMinutes(last.end) : 7 * 60;
    const start = Math.min(lastEnd + 60, 22 * 60);
    return { start: toHHMM(start), end: toHHMM(Math.min(start + 4 * 60, 23 * 60 + 59)) };
}

export function defaultWorkSchedule(): WorkSchedule {
    const workday = () => [
        { start: "08:00", end: "12:00" },
        { start: "14:00", end: "18:00" },
    ];
    return {
        sessionMinutes: 50,
        bufferMinutes: 10,
        days: Array.from({ length: 7 }, (_, d) => (WEEKDAYS.includes(d) ? workday() : [])),
    };
}

export function validateWorkSchedule(schedule: WorkSchedule): string | null {
    if (!Number.isInteger(schedule.sessionMinutes) || schedule.sessionMinutes < 10 || schedule.sessionMinutes > 240) {
        return i18n.t("perfil:schedule.sessionMinutesRange");
    }
    if (!Number.isInteger(schedule.bufferMinutes) || schedule.bufferMinutes < 0 || schedule.bufferMinutes > 120) {
        return i18n.t("perfil:schedule.bufferMinutesRange");
    }
    for (const { day, labelKey } of WEEK_ORDER) {
        for (const shift of schedule.days[day]) {
            if (!TIME_24H_REGEX.test(shift.start) || !TIME_24H_REGEX.test(shift.end)) {
                return i18n.t("perfil:schedule.timeFormat", { day: i18n.t(`perfil:${labelKey}`) });
            }
            if (shift.start >= shift.end) {
                return i18n.t("perfil:schedule.endBeforeStart", { day: i18n.t(`perfil:${labelKey}`) });
            }
        }
    }
    return null;
}
