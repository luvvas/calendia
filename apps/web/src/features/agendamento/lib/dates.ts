import { addDays } from "date-fns";
import { dateFormat } from "@/i18n/format";

export const WEEKDAY_KEYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const;

export function formatDay(date: Date): string {
    return dateFormat({ day: "numeric", month: "long", year: "numeric" }).format(date);
}

export function formatFullDay(date: Date): string {
    return dateFormat({ weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(date);
}

export function formatMonth(date: Date): string {
    return dateFormat({ month: "long", year: "numeric" }).format(date);
}

export function formatDayMonthShort(date: Date): string {
    return dateFormat({ day: "numeric", month: "short" }).format(date);
}

export function formatMonthShort(date: Date): string {
    return dateFormat({ month: "short" }).format(date).replace(".", "");
}

export function formatWeekdayDate(date: Date): string {
    return dateFormat({ weekday: "short", day: "2-digit", month: "2-digit" }).format(date);
}

export function getMonday(date: Date): Date {
    const d = new Date(date);
    const day = d.getDay();
    d.setDate(d.getDate() - (day === 0 ? 6 : day - 1));
    d.setHours(0, 0, 0, 0);
    return d;
}

export function startOfDay(date: Date): Date {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

export function isSameDay(a: Date, b: Date): boolean {
    return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

export function isSameMonth(a: Date, b: Date): boolean {
    return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth();
}

export function dayKey(date: Date): string {
    return date.toISOString().split("T")[0];
}

const MONTH_GRID_DAYS = 42;

export function getMonthGrid(date: Date): Date[] {
    const start = getMonday(new Date(date.getFullYear(), date.getMonth(), 1));
    return Array.from(
        { length: MONTH_GRID_DAYS },
        (_, i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i)
    );
}

export function monthPeriod(date: Date): { from: Date; to: Date } {
    const grid = getMonthGrid(date);
    return { from: addDays(grid[0], -1), to: addDays(grid[grid.length - 1], 2) };
}
