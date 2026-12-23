/// <reference types="bun" />

import { describe, expect, it } from "bun:test";
import { createAppointment, createPatient, localDate, signUp, type TestUser } from "./setup/helpers";

const dayKey = (date: Date) => date.toISOString().slice(0, 10);

function summaryOf(user: TestUser) {
    const now = new Date();
    return user.caller.home.summary({
        today: dayKey(localDate(0)),
        monthStart: new Date(now.getFullYear(), now.getMonth(), 1),
        monthEnd: new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999),
    });
}

describe("resumo da tela de início", () => {
    it("traz só o resumo, na ordem certa e sem dado que a tela não usa", async () => {
        const ana = await signUp("Ana Resumo");
        const born = localDate(5);
        const joana = await createPatient(ana, {
            nome: "Joana Lima",
            cpf: "52998224725",
            dataNascimento: new Date(Date.UTC(1990, born.getMonth(), born.getDate())),
        });
        await createPatient(ana, { nome: "Sem Nascimento" });

        await createAppointment(ana, joana, { date: localDate(0), startTime: "14:00", endTime: "14:50" });
        await createAppointment(ana, joana, { date: localDate(0), startTime: "09:00", endTime: "09:50", status: "completed" });
        await createAppointment(ana, joana, { date: localDate(0), startTime: "11:00", endTime: "11:50", status: "cancelled" });
        for (let i = 1; i <= 9; i++) await createAppointment(ana, joana, { date: localDate(i * 7), startTime: "10:00", endTime: "10:50" });

        const tx = { type: "income" as const, description: "Sessão", date: localDate(0), patientId: joana };
        await ana.caller.financial.create({ ...tx, amount: 150, status: "paid" });
        for (let i = 0; i < 6; i++) await ana.caller.financial.create({ ...tx, amount: 10, date: localDate(-i), status: "pending" });
        await ana.caller.financial.create({ ...tx, type: "expense", amount: 40, date: localDate(1), status: "pending" });

        const record = await ana.caller.clinicalRecord.create({ title: "Rascunho", patientId: joana, textContent: "conteúdo sigiloso" });
        const signed = await ana.caller.clinicalRecord.create({ title: "Assinado", patientId: joana });
        await ana.caller.clinicalRecord.finalize({ id: signed.id });

        const summary = await summaryOf(ana);
        const today = summary.week.filter((s) => dayKey(s.date) === dayKey(localDate(0)));
        expect(today.map((s) => s.startTime)).toEqual(["09:00", "14:00"]);
        expect(summary.upcoming).toHaveLength(8);
        expect(summary.upcoming[0]).toMatchObject({ startTime: "14:00", patientNome: "Joana Lima" });
        expect(summary.patientCount).toBe(2);
        expect(summary.birthdays).toMatchObject({ total: 1, items: [{ nome: "Joana Lima", daysUntil: 5 }] });
        expect(summary.pendingPayments).toMatchObject({ total: 7, toReceive: 60 });
        expect(summary.pendingPayments.items).toHaveLength(5);
        expect(dayKey(summary.pendingPayments.items[0].date)).toBe(dayKey(localDate(-5)));
        expect(summary.unsignedRecords).toMatchObject({ total: 1, items: [{ id: record.id, title: "Rascunho", patientNome: "Joana Lima" }] });

        const body = JSON.stringify(summary);
        expect(body).not.toContain("sigiloso");
        expect(body).not.toContain("52998224725");
    });

    it("soma no mês só as receitas do período", async () => {
        const ana = await signUp("Ana Mês");
        const tx = { type: "income" as const, description: "Sessão", amount: 100 };
        const now = new Date();
        await ana.caller.financial.create({ ...tx, date: new Date(now.getFullYear(), now.getMonth(), 15) });
        await ana.caller.financial.create({ ...tx, date: new Date(now.getFullYear(), now.getMonth() - 1, 15) });
        await ana.caller.financial.create({ ...tx, type: "expense", date: new Date(now.getFullYear(), now.getMonth(), 15) });
        expect((await summaryOf(ana)).monthIncome).toBe(100);
    });

    it("não mostra nada de outra psicóloga", async () => {
        const ana = await signUp("Ana Dona");
        const bia = await signUp("Bia Outra");
        const patientId = await createPatient(ana, { dataNascimento: new Date("1990-01-01") });
        await createAppointment(ana, patientId, { date: localDate(0) });
        await ana.caller.financial.create({ type: "income", description: "x", amount: 10, date: new Date(), patientId, status: "pending" });
        await ana.caller.clinicalRecord.create({ title: "x", patientId });

        const empty = { total: 0, items: [] };
        expect(await summaryOf(bia)).toEqual({
            week: [],
            upcoming: [],
            patientCount: 0,
            monthIncome: 0,
            birthdays: empty,
            pendingPayments: { ...empty, toReceive: 0 },
            unsignedRecords: empty,
        });
    });
});

describe("agenda por período", () => {
    it("lista só o período pedido e acha a série inteira fora dele", async () => {
        const ana = await signUp("Ana Agenda");
        const bia = await signUp("Bia Agenda");
        const patientId = await createPatient(ana);
        await createAppointment(ana, patientId, { date: localDate(1), startTime: "08:00", endTime: "08:50" });
        await createAppointment(ana, patientId, { date: localDate(2), startTime: "10:00", endTime: "10:50", repeat: { count: 3 } });
        await createAppointment(ana, patientId, { date: localDate(3), startTime: "12:00", endTime: "12:50", repeat: { count: 2 } });

        const period = { from: localDate(1), to: localDate(4) };
        const listed = await ana.caller.appointment.list(period);
        expect(listed.map((a) => a.startTime).sort()).toEqual(["08:00", "10:00", "12:00"]);
        expect(await ana.caller.appointment.list()).toHaveLength(6);

        const seriesId = listed.find((a) => a.startTime === "10:00")!.seriesId!;
        expect(await ana.caller.appointment.seriesMembers({ seriesId })).toHaveLength(3);
        expect(await bia.caller.appointment.seriesMembers({ seriesId })).toEqual([]);

        const window = { from: localDate(0), to: localDate(15) };
        const ending = await ana.caller.appointment.endingSeries(window);
        expect(ending.map((a) => [a.startTime, dayKey(a.date)])).toEqual([["12:00", dayKey(localDate(10))]]);
        expect(await bia.caller.appointment.endingSeries(window)).toEqual([]);
    });
});

describe("listas sem conteúdo", () => {
    it("diz se há arquivo sem mandar o texto do prontuário nem do documento", async () => {
        const ana = await signUp("Ana Listas");
        const patientId = await createPatient(ana);
        await ana.caller.clinicalRecord.create({ title: "Evolução", patientId, textContent: "conteúdo sigiloso" });
        await ana.caller.document.create({ title: "Vazio" });
        await ana.caller.document.create({ title: "Antigo", content: "data:application/pdf;base64,JVBERg==" });

        const records = await ana.caller.clinicalRecord.list({ patientId });
        expect(records).toMatchObject([{ title: "Evolução", hasFile: false }]);
        expect(JSON.stringify(records)).not.toContain("sigiloso");
        expect((await ana.caller.clinicalRecord.getById({ id: records[0].id }))?.textContent).toBe("conteúdo sigiloso");

        const documents = await ana.caller.document.list();
        expect(Object.fromEntries(documents.map((d) => [d.title, d.hasFile]))).toEqual({ Vazio: false, Antigo: true });
        expect(JSON.stringify(documents)).not.toContain("JVBERg");
    });
});
