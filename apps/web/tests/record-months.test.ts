import { describe, expect, test } from "bun:test";
import { groupByMonth } from "../src/features/pacientes/record-months";

const on = (id: string, year: number, month: number, day: number) => ({ id, dateOfService: new Date(year, month - 1, day, 12) });

describe("groupByMonth", () => {
    test("agrupa por mês mantendo a ordem recebida", () => {
        const groups = groupByMonth([on("a", 2026, 12, 18), on("b", 2026, 12, 11), on("c", 2026, 10, 16)]);
        expect(groups.map((g) => [g.month, g.records.map((r) => r.id)])).toEqual([
            ["2026-12", ["a", "b"]],
            ["2026-10", ["c"]],
        ]);
    });

    test("não mistura o mesmo mês de anos diferentes", () => {
        expect(groupByMonth([on("a", 2026, 1, 5), on("b", 2025, 1, 5)])).toHaveLength(2);
    });

    test("lista vazia", () => {
        expect(groupByMonth([])).toEqual([]);
    });
});
