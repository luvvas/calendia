/// <reference types="bun" />

import { describe, expect, test } from "bun:test";
import { editableTitle, suggestedTitle } from "../src/features/pacientes/record-title";

const dateOfService = new Date(2026, 2, 10, 12);

describe("título sugerido do registro", () => {
    test("usa a categoria e a data; sem data, só a categoria", () => {
        expect(suggestedTitle("evolucao", dateOfService)).toBe("Evolução de 10/03/2026");
        expect(suggestedTitle("outro", dateOfService)).toBe("Registro de 10/03/2026");
        expect(suggestedTitle("evolucao", undefined)).toBe("Evolução");
    });

    test("na edição, o título sugerido volta vazio para acompanhar a data; o escrito à mão fica", () => {
        const record = { category: "evolucao", dateOfService };
        expect(editableTitle({ ...record, title: "Evolução de 10/03/2026" })).toBe("");
        expect(editableTitle({ ...record, title: "Primeira sessão" })).toBe("Primeira sessão");
    });
});
