import { i18n } from "@/i18n";

export const DEFAULT_REMINDER_MINUTES = 1440;

const PRESET_MINUTES = [30, 60, 120, 180, 360, 720, 1440, 2880];

export function reminderLabel(minutes: number): string {
    if (minutes % 60 === 0) return i18n.t("reminder.hours", { count: minutes / 60 });
    return i18n.t("reminder.minutes", { count: minutes });
}

export function reminderOptions(current?: number | null): { value: string; label: string }[] {
    const minutes = current && !PRESET_MINUTES.includes(current) ? [...PRESET_MINUTES, current].sort((a, b) => a - b) : PRESET_MINUTES;
    return minutes.map((m) => ({ value: String(m), label: reminderLabel(m) }));
}
