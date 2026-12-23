/// <reference types="bun" />

import { describe, expect, test } from "bun:test";
import { addDays } from "date-fns";
import { getMonday, getMonthGrid, monthPeriod } from "../src/features/agendamento/lib/dates";

describe("monthPeriod", () => {
    test("cobre a grade do mês e a semana de qualquer dia dele, com um dia de folga de cada lado", () => {
        for (let month = 0; month < 12; month++) {
            for (const day of [1, 15, new Date(2026, month + 1, 0).getDate()]) {
                const date = new Date(2026, month, day, 22, 30);
                const { from, to } = monthPeriod(date);
                const grid = getMonthGrid(date);
                const monday = getMonday(date);
                const nextMonday = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 7);
                expect(from.getTime()).toBe(addDays(grid[0], -1).getTime());
                expect(to.getTime()).toBe(addDays(grid[41], 2).getTime());
                expect(monday.getTime()).toBeGreaterThanOrEqual(from.getTime());
                expect(nextMonday.getTime()).toBeLessThanOrEqual(to.getTime());
            }
        }
    });
});
