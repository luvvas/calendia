/// <reference types="bun" />

import { describe, expect, it } from "bun:test";
import { tabWithError } from "../src/features/pacientes/patient-form-tabs";
import { matchesSearch } from "../src/utils/search";

describe("aba com erro no cadastro de paciente", () => {
    it("vai para a primeira aba com erro", () => {
        expect(tabWithError({ telefone: {}, cpf: {} }, "contrato")).toBe("identidade");
        expect(tabWithError({ email: {} }, "identidade")).toBe("local");
    });

    it("fica na aba atual quando ela tem erro ou o campo é desconhecido", () => {
        expect(tabWithError({ telefone: {}, cpf: {} }, "local")).toBe("local");
        expect(tabWithError({ outro: {} }, "contrato")).toBe("contrato");
    });
});

describe("busca por nome", () => {
    it("ignora acentos, maiúsculas e palavras do meio", () => {
        expect(matchesSearch("Víctor de Albuquerque", "victor albu")).toBe(true);
        expect(matchesSearch("Ana", "")).toBe(true);
        expect(matchesSearch("Ana", "bia")).toBe(false);
    });
});
