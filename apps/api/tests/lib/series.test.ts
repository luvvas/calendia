/// <reference types="bun" />

import { describe, expect, test } from "bun:test";
import { dayOffset, MAX_SERIES_WEEKS, seriesTooLong, shiftDays, weeklyDates } from "../../src/lib/series";

const keys = (dates: Date[]) => dates.map((d) => d.toISOString().slice(0, 10));
const START = new Date("2026-05-20T03:00:00.000Z");

describe("weeklyDates", () => {
    test("gera N semanas a partir da primeira data", () => {
        expect(keys(weeklyDates(START, { count: 3 }))).toEqual(["2026-05-20", "2026-05-27", "2026-06-03"]);
    });

    test("até uma data inclui a semana que cai nela e para antes da seguinte", () => {
        expect(keys(weeklyDates(START, { until: new Date("2026-06-03T03:00:00.000Z") }))).toHaveLength(3);
        expect(keys(weeklyDates(START, { until: new Date("2026-06-09T03:00:00.000Z") }))).toHaveLength(3);
        expect(weeklyDates(START, { until: new Date("2026-05-19T03:00:00.000Z") })).toEqual([]);
    });

    test("nunca passa do limite de semanas", () => {
        expect(weeklyDates(START, { count: 500 })).toHaveLength(MAX_SERIES_WEEKS);
        expect(weeklyDates(START, { until: new Date("2030-01-01T03:00:00.000Z") })).toHaveLength(MAX_SERIES_WEEKS);
        expect(seriesTooLong(START, new Date("2027-05-19T03:00:00.000Z"))).toBe(true);
        expect(seriesTooLong(START, new Date("2027-05-18T03:00:00.000Z"))).toBe(false);
    });
});

describe("dayOffset e shiftDays", () => {
    test("contam dias no fuso de São Paulo, não em UTC", () => {
        const lateNight = new Date("2026-05-21T02:30:00.000Z");
        expect(dayOffset(START, lateNight)).toBe(0);
        expect(dayOffset(START, new Date("2026-05-22T03:00:00.000Z"))).toBe(2);
        expect(dayOffset(START, new Date("2026-05-18T03:00:00.000Z"))).toBe(-2);
        expect(shiftDays(START, 2).toISOString()).toBe("2026-05-22T03:00:00.000Z");
    });
});
