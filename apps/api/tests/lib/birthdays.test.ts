/// <reference types="bun" />

import { describe, expect, it } from "bun:test";
import { upcomingBirthday } from "../../src/lib/birthdays";

const born = (date: string) => new Date(`${date}T00:00:00Z`);

describe("upcomingBirthday", () => {
    it("conta o dia de hoje e o limite da janela", () => {
        expect(upcomingBirthday(born("1990-12-23"), "2026-12-23", 30)).toEqual({ daysUntil: 0, dayMonth: "23/12", turningAge: 36 });
        expect(upcomingBirthday(born("1990-01-22"), "2026-12-23", 30)).toEqual({ daysUntil: 30, dayMonth: "22/01", turningAge: 37 });
        expect(upcomingBirthday(born("1990-01-23"), "2026-12-23", 30)).toBeNull();
        expect(upcomingBirthday(born("1990-12-22"), "2026-12-23", 30)).toBeNull();
    });

    it("ignora data ilegível em vez de derrubar o resumo", () => {
        expect(upcomingBirthday(new Date("v1:cifra-ilegivel"), "2026-12-23", 30)).toBeNull();
    });

    it("comemora 29 de fevereiro em 1º de março fora dos anos bissextos", () => {
        expect(upcomingBirthday(born("2000-02-29"), "2027-02-20", 30)?.dayMonth).toBe("01/03");
        expect(upcomingBirthday(born("2000-02-29"), "2028-02-20", 30)?.dayMonth).toBe("29/02");
    });
});
