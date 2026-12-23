/// <reference types="bun" />

import { describe, expect, it } from "bun:test";
import { daySummary, greeting, isNight } from "../src/features/inicio/day-summary";
import type { HomeSession } from "../src/features/inicio/types";

const at = (hour: number, minute = 0) => new Date(2026, 11, 23, hour, minute);

function session(startTime: string, overrides: Partial<HomeSession> = {}): HomeSession {
    const [hour] = startTime.split(":");
    return { id: startTime, dayKey: "2026-12-23", startTime, endTime: `${hour}:50`, patientName: "Elisa Melo", status: "confirmado", ...overrides };
}

describe("resumo do dia", () => {
    it("diz quantas sessões há e qual é a próxima, em qualquer ordem", () => {
        const sessions = [session("15:00"), session("10:00", { patientName: "Joana Lima", status: "concluido" })];
        expect(daySummary(sessions, at(11))).toBe("Você tem 2 sessões hoje. A próxima é às 15:00, com Elisa.");
        expect(daySummary([session("15:00")], at(11))).toBe("Você tem 1 sessão hoje. A próxima é às 15:00, com Elisa.");
    });

    it("ignora canceladas e outros dias", () => {
        expect(daySummary([session("15:00", { status: "cancelado" }), session("16:00", { dayKey: "2026-12-24" })], at(11))).toBe(
            "Você não tem sessões hoje."
        );
    });

    it("diz o espaço quando a tela está filtrada", () => {
        expect(daySummary([], at(11), "em Clínica Harmonia")).toBe("Você não tem sessões hoje em Clínica Harmonia.");
        expect(daySummary([session("15:00")], at(11), "em Clínica Harmonia")).toBe(
            "Você tem 1 sessão hoje em Clínica Harmonia. A próxima é às 15:00, com Elisa."
        );
    });

    it("distingue a última em andamento do dia encerrado", () => {
        expect(daySummary([session("15:00")], at(15, 10))).toBe("Você tem 1 sessão hoje. A última já começou.");
        expect(daySummary([session("15:00")], at(19))).toBe("Suas sessões de hoje já terminaram.");
    });
});

describe("hora do dia", () => {
    it("escolhe a saudação e acende a luminária à noite", () => {
        expect([at(8), at(13), at(20)].map(greeting)).toEqual(["Bom dia", "Boa tarde", "Boa noite"]);
        expect([at(5), at(6), at(17, 59), at(18)].map(isNight)).toEqual([true, false, false, true]);
    });
});
