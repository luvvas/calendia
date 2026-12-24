/// <reference types="bun" />

import { describe, expect, test } from "bun:test";
import { buildRecordCover, toPrintable, type CoverInput } from "../../src/lib/record-cover";

const input: CoverInput = {
    patient: [["Nome", "Ana"]],
    psychologistName: "Bia",
    crp: null,
    issuedAt: "24/12/2026, 10:00",
    requester: "paciente",
    requestedOn: "23/12/2026",
    period: "todo o acompanhamento",
    omitsTestMaterial: true,
    items: [],
};

const pages = (pdf: Uint8Array) => Buffer.from(pdf).toString("latin1").match(/\/Type \/Page\b/g)?.length;

describe("capa do prontuário", () => {
    test("mantém símbolos clínicos, tira invisíveis e marca o que a fonte não tem", () => {
        const print = (text: string) => toPrintable(text, (codePoint) => codePoint < 0x1f000);
        expect(print("PHQ-9 ≥ 10 → moderado − ok")).toBe("PHQ-9 ≥ 10 → moderado − ok");
        expect(print("Joa\u0303o\u200b\r\nb\u0007")).toBe("João\nb");
        expect(print("10\u202fmg 😀")).toBe("10 mg [?]");
    });

    test("gera PDF com uma página de índice e uma por texto, sem páginas em branco", async () => {
        const item = { date: "01/12/2026", title: "Sessão", kind: "Evolução", fileName: null, link: null, text: "Relato 😀", missing: false };
        const pdf = await buildRecordCover({ ...input, items: [item, { ...item, text: null }] });
        expect(Buffer.from(pdf.slice(0, 5)).toString()).toBe("%PDF-");
        expect(pages(pdf)).toBe(2);
    });

    test("índice longo pagina", async () => {
        const items = Array.from({ length: 120 }, (_, i) => ({
            date: "01/12/2026", title: `Sessão ${i}`, kind: "Evolução", fileName: `prontuario/${i}.pdf`, link: null, text: null, missing: i === 0,
        }));
        expect(pages(await buildRecordCover({ ...input, items }))).toBeGreaterThan(5);
    });
});
