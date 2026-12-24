/// <reference types="bun" />

import { expect, test } from "bun:test";
import { planTransactions } from "../../src/db/demo-finance";
import { demoPerson } from "../../src/db/demo-people";

test("cada mês fechado tem aluguel e sobra dinheiro, e nada cai no futuro", () => {
    const now = new Date(2027, 2, 3, 15);
    const incomeUntil = new Date(2027, 1, 17);
    const payers = Array.from({ length: 30 }, (_, i) => ({ id: String(i), valorSessao: 180, startedAt: new Date(2025, 0, 1) }));
    const planned = planTransactions(payers, { now, months: 11, payersPerMonth: 24, incomeUntil });

    for (const { date } of planned) expect(date <= now).toBe(true);
    for (let back = 11; back >= 2; back--) {
        const month = new Date(2027, 2 - back, 1).getMonth();
        const inMonth = planned.filter(({ date }) => date.getMonth() === month);
        const total = (type: string) => inMonth.filter((t) => t.type === type).reduce((sum, { amount }) => sum + amount, 0);
        expect(inMonth.filter(({ category }) => category === "Aluguel")).toHaveLength(1);
        expect(total("income")).toBeGreaterThan(total("expense"));
    }
});

test("em qualquer dia do mês, o mês atual não aparece no vermelho", () => {
    const payers = Array.from({ length: 30 }, (_, i) => ({ id: String(i), valorSessao: 150, startedAt: new Date(2025, 0, 1) }));
    for (const [payersPerMonth, expenseScale] of [[24, 1], [6, 0.4]]) {
        for (let day = 1; day <= 31; day++) {
            const now = new Date(2026, 11, day, 15);
            const planned = planTransactions(payers, { now, months: 2, payersPerMonth, expenseScale, incomeUntil: new Date(2026, 11, day - 14) });
            const balance = planned
                .filter(({ date }) => date.getMonth() === 11)
                .reduce((sum, { type, amount }) => sum + (type === "income" ? amount : -amount), 0);
            expect(balance, `${payersPerMonth} pagantes, dia ${day}`).toBeGreaterThanOrEqual(0);
        }
    }
});

test("ninguém paga antes de começar o acompanhamento", () => {
    const startedAt = new Date(2026, 9, 10);
    const planned = planTransactions([{ id: "a", valorSessao: 200, startedAt }], {
        now: new Date(2026, 11, 24),
        months: 11,
        payersPerMonth: 5,
        incomeUntil: new Date(2026, 11, 10),
    });
    for (const { date } of planned.filter(({ type }) => type === "income")) expect(date > startedAt).toBe(true);
});

test("pacientes fictícios nunca recebem e-mail ou telefone de alguém real", () => {
    for (let i = 0; i < 200; i++) {
        const { nome, email, telefone } = demoPerson();
        expect(email).toMatch(/^[a-z.]+@example\.com$/);
        expect(telefone).toMatch(/^\(\d{2}\) 90000-\d{4}$/);
        expect(nome).not.toMatch(/\b(Dr|Dra|Sr|Sra|Srta|Jr)\b/);
    }
});
