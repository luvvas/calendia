/// <reference types="bun" />

import { describe, expect, test } from "bun:test";
import {
    addDays,
    dayDiff,
    laterInSeries,
    MAX_SERIES_WEEKS,
    seriesEndingSoon,
    weeklyDates,
} from "../src/features/agendamento/lib/series";

const day = (y: number, m: number, d: number, h = 0) => new Date(y, m - 1, d, h);
const ymd = (d: Date) => [d.getFullYear(), d.getMonth() + 1, d.getDate()];

describe("weeklyDates", () => {
    test("gera N semanas no mesmo dia da semana", () => {
        const dates = weeklyDates(day(2026, 5, 20), { count: 3 });
        expect(dates.map(ymd)).toEqual([
            [2026, 5, 20],
            [2026, 5, 27],
            [2026, 6, 3],
        ]);
    });

    test("até uma data inclui a semana dela e respeita o limite", () => {
        expect(weeklyDates(day(2026, 5, 20), { until: day(2026, 6, 3) })).toHaveLength(3);
        expect(weeklyDates(day(2026, 5, 20), { until: day(2026, 6, 2) })).toHaveLength(2);
        expect(weeklyDates(day(2026, 5, 20), { until: day(2026, 5, 19) })).toHaveLength(0);
        expect(weeklyDates(day(2026, 5, 20), { count: 999 })).toHaveLength(MAX_SERIES_WEEKS);
    });
});

describe("dayDiff e addDays", () => {
    test("ignoram o horário", () => {
        expect(dayDiff(day(2026, 5, 20, 23), day(2026, 5, 21, 1))).toBe(1);
        expect(dayDiff(day(2026, 5, 20), day(2026, 5, 18))).toBe(-2);
        expect(ymd(addDays(day(2026, 5, 30), 3))).toEqual([2026, 6, 2]);
    });
});

const apt = (id: string, date: Date, seriesId: string | null, isMine = true) => ({ id, date, seriesId, isMine });

describe("laterInSeries", () => {
    test("devolve as próximas sessões da mesma série, em ordem", () => {
        const s1 = apt("s1", day(2026, 5, 20), "x");
        const all = [apt("s3", day(2026, 6, 3), "x"), s1, apt("s0", day(2026, 5, 13), "x"), apt("s2", day(2026, 5, 27), "x"), apt("o", day(2026, 5, 27), "y")];
        expect(laterInSeries(all, s1).map((a) => a.id)).toEqual(["s2", "s3"]);
        expect(laterInSeries(all, apt("solo", day(2026, 5, 20), null))).toEqual([]);
    });
});

describe("seriesEndingSoon", () => {
    test("avisa só das séries cuja última sessão cai nas próximas 2 semanas", () => {
        const today = day(2026, 5, 20);
        const all = [
            apt("a1", day(2026, 5, 20), "a"),
            apt("a2", day(2026, 5, 27), "a"),
            apt("b1", day(2026, 6, 10), "b"),
            apt("b2", day(2026, 6, 17), "b"),
            apt("c1", day(2026, 5, 13), "c"),
            apt("d1", day(2026, 5, 22), "d", false),
        ];
        const result = seriesEndingSoon(all, today);
        expect(result.map((r) => [r.seriesId, r.last.id, r.daysLeft])).toEqual([["a", "a2", 7]]);
    });
});
