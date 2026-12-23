import { startOfDay } from "./dates";

export const DEFAULT_SERIES_WEEKS = 12;
export const MAX_SERIES_WEEKS = 52;
export const SERIES_ENDING_DAYS = 14;

const DAY_MS = 24 * 60 * 60 * 1000;

export type SeriesRepeat = { count: number } | { until: Date };

export function addDays(date: Date, days: number): Date {
    const result = new Date(date);
    result.setDate(result.getDate() + days);
    return result;
}

export function dayDiff(from: Date, to: Date): number {
    return Math.round((startOfDay(to).getTime() - startOfDay(from).getTime()) / DAY_MS);
}

export function weeklyDates(start: Date, repeat: SeriesRepeat): Date[] {
    const weeks =
        "count" in repeat ? repeat.count : Math.floor(dayDiff(start, repeat.until) / 7) + 1;
    const total = Math.max(0, Math.min(weeks, MAX_SERIES_WEEKS));
    return Array.from({ length: total }, (_, i) => addDays(start, i * 7));
}

export interface SeriesMember {
    id: string;
    date: Date;
    seriesId?: string | null;
    isMine: boolean;
}

export function laterInSeries<T extends SeriesMember>(appointments: T[], current: SeriesMember): T[] {
    if (!current.seriesId) return [];
    const from = startOfDay(current.date).getTime();
    return appointments
        .filter((a) => a.isMine && a.seriesId === current.seriesId && a.id !== current.id)
        .filter((a) => startOfDay(a.date).getTime() >= from)
        .sort((a, b) => a.date.getTime() - b.date.getTime());
}

export interface EndingSeries<T> {
    seriesId: string;
    last: T;
    daysLeft: number;
}

export function seriesEndingSoon<T extends SeriesMember>(appointments: T[], today: Date): EndingSeries<T>[] {
    const lastBySeries = new Map<string, T>();
    for (const a of appointments) {
        if (!a.isMine || !a.seriesId) continue;
        const current = lastBySeries.get(a.seriesId);
        if (!current || a.date.getTime() > current.date.getTime()) lastBySeries.set(a.seriesId, a);
    }
    const result: EndingSeries<T>[] = [];
    for (const [seriesId, last] of lastBySeries) {
        const daysLeft = dayDiff(today, last.date);
        if (daysLeft >= 0 && daysLeft <= SERIES_ENDING_DAYS) result.push({ seriesId, last, daysLeft });
    }
    return result.sort((a, b) => a.daysLeft - b.daysLeft);
}
