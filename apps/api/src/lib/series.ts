import { localDay } from "./work-schedule";

export const MAX_SERIES_WEEKS = 52;

const DAY_MS = 24 * 60 * 60 * 1000;
const WEEK_MS = 7 * DAY_MS;

export interface SeriesRepeat {
    count?: number;
    until?: Date;
}

function keyToUtc(key: string): number {
    return Date.parse(`${key}T00:00:00Z`);
}

export function dayOffset(from: Date, to: Date): number {
    return Math.round((keyToUtc(localDay(to).key) - keyToUtc(localDay(from).key)) / DAY_MS);
}

export function shiftDays(date: Date, days: number): Date {
    return new Date(date.getTime() + days * DAY_MS);
}

export function weeklyDates(start: Date, repeat: SeriesRepeat): Date[] {
    if (repeat.until) {
        const weeks = Math.floor(dayOffset(start, repeat.until) / 7) + 1;
        if (weeks < 1) return [];
        return Array.from({ length: Math.min(weeks, MAX_SERIES_WEEKS) }, (_, i) => new Date(start.getTime() + i * WEEK_MS));
    }
    const count = Math.max(0, Math.min(repeat.count ?? 0, MAX_SERIES_WEEKS));
    return Array.from({ length: count }, (_, i) => new Date(start.getTime() + i * WEEK_MS));
}

export function seriesTooLong(start: Date, until: Date): boolean {
    return dayOffset(start, until) >= MAX_SERIES_WEEKS * 7;
}
