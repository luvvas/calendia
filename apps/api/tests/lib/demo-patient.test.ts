/// <reference types="bun" />

import { expect, test } from "bun:test";
import { DEMO_SESSIONS, TEMPLATES } from "../../src/db/demo-clinical";
import { buildDemoPdf } from "../../src/db/demo-documents";
import { DEMO_ANSWERS } from "../../src/db/demo-forms";
import { birthDateFor, pickStarts, planDemoSessions } from "../../src/db/demo-patient";

const DAY_MS = 24 * 60 * 60 * 1000;
const WEEK = Array.from({ length: 7 }, (_, day) => new Date(2026, 11, 21 + day, 15));

test("em qualquer dia da semana, a agenda da paciente fica em dia útil e no lado certo de hoje", () => {
    for (const now of WEEK) {
        for (const { date, status } of planDemoSessions(now)) {
            expect([0, 6]).not.toContain(date.getDay());
            expect(date > now).toBe(status === "confirmed");
        }
    }
});

test("cada resposta do diário chega antes da sessão que fala dela", () => {
    const weeksAgoOf: Record<string, number> = { "diario-1": 3, "diario-2": 2, "pensamentos-1": 1, "diario-3": 1 };
    expect(DEMO_ANSWERS.map(({ key }) => key).sort()).toEqual(Object.keys(weeksAgoOf).sort());
    for (const now of WEEK) {
        const sessions = planDemoSessions(now);
        for (const { key, daysAgo } of DEMO_ANSWERS) {
            const answeredAt = new Date(now.getTime() - (daysAgo - 0.5) * DAY_MS);
            const session = sessions.find(({ weeksAgo }) => weeksAgo === weeksAgoOf[key])!;
            const previous = sessions.find(({ weeksAgo }) => weeksAgo === weeksAgoOf[key] + 1)!;
            expect(answeredAt < new Date(session.date.getTime() + 10 * 60 * 60 * 1000), `${key} ${now}`).toBe(true);
            expect(answeredAt > previous.date, `${key} ${now}`).toBe(true);
        }
    }
});

test("sessão cancelada não tem registro, e as realizadas têm", () => {
    for (const { status, record } of DEMO_SESSIONS) expect(!!record).toBe(status === "completed");
});

test("os modelos viram PDF", async () => {
    for (const demo of TEMPLATES) expect((await buildDemoPdf(demo)).subarray(0, 5).toString()).toBe("%PDF-");
});

test("a paciente tem 34 anos na anamnese e hoje, em qualquer mês", () => {
    for (let month = 0; month < 12; month++) {
        const now = new Date(2027, month, 10);
        const birth = birthDateFor(planDemoSessions(now)[0].date);
        for (const day of [planDemoSessions(now)[0].date, now]) {
            const hadBirthday = new Date(day.getFullYear(), birth.getMonth(), birth.getDate()) <= day;
            expect(day.getFullYear() - birth.getFullYear() - (hadBirthday ? 0 : 1), String(now)).toBe(34);
        }
    }
});

test("o horário respeita o expediente e não encosta em outra sessão", () => {
    const [monday, tuesday] = [new Date(2026, 11, 21), new Date(2026, 11, 22)];
    const day = [{ start: "08:00", end: "12:00" }];
    const schedule = { sessionMinutes: 50, bufferMinutes: 10, days: Array.from({ length: 7 }, () => day) };
    expect(pickStarts([monday, tuesday], [], schedule)).toEqual(["10:00", "10:00"]);
    const overlapping = { date: monday, startTime: "10:30", endTime: "11:20" };
    expect(pickStarts([monday, tuesday], [overlapping], schedule)).toEqual(["08:00", "08:00"]);
    const early = { date: tuesday, startTime: "08:00", endTime: "08:50" };
    expect(pickStarts([monday, tuesday], [overlapping, early], schedule)).toEqual(["09:00", "09:00"]);
    const nine = { date: tuesday, startTime: "09:00", endTime: "09:50" };
    expect(pickStarts([monday, tuesday], [overlapping, early, nine], schedule)).toEqual(["08:00", "10:00"]);
});
