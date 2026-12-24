/// <reference types="bun" />

import { describe, expect, it } from "bun:test";
import { collectAnswers } from "../src/features/formularios/answers";
import { createFormSchema, toFormInput, toFormValues } from "../src/features/formularios/form-schema";
import type { FormQuestion } from "../src/features/formularios/types";
import { i18n } from "../src/i18n";

const schema = createFormSchema(i18n.getFixedT("pt-BR", "formularios"));
const choice = (options: string) => ({
    title: "Diário",
    questions: [{ id: "q1", type: "escolha" as const, label: "Humor", required: true, options }],
});

describe("formulário da psicóloga", () => {
    it("transforma as linhas em opções e volta ao mesmo texto", () => {
        const input = toFormInput(choice(" Bom \n\nRuim"));
        expect(input.questions[0]).toEqual({ id: "q1", type: "escolha", label: "Humor", required: true, options: ["Bom", "Ruim"] });
        expect(toFormValues(input as { title: string; questions: FormQuestion[] })).toEqual(choice("Bom\nRuim"));
    });

    it("descarta as opções quando a pergunta não é de escolha", () => {
        const values = choice("Bom\nRuim");
        const input = toFormInput({ ...values, questions: [{ ...values.questions[0], type: "texto" }] });
        expect(input.questions[0]).not.toHaveProperty("options");
    });

    it("exige de 2 a 20 opções diferentes", () => {
        expect(schema.safeParse(choice("Bom\nRuim")).success).toBe(true);
        expect(schema.safeParse(choice("Bom")).success).toBe(false);
        expect(schema.safeParse(choice("Bom\nBom ")).success).toBe(false);
        expect(schema.safeParse(choice(Array.from({ length: 21 }, (_, i) => `o${i}`).join("\n"))).success).toBe(false);
    });
});

it("respostas do paciente: zero e não contam como resposta; vazio obrigatório é apontado", () => {
    const questions: FormQuestion[] = [
        { id: "a", type: "escala", label: "a", required: true },
        { id: "b", type: "sim_nao", label: "b", required: true },
        { id: "c", type: "texto", label: "c", required: true },
        { id: "d", type: "texto", label: "d", required: false },
    ];
    expect(collectAnswers(questions, { a: 0, b: false, c: "  ", d: "" })).toEqual({ answers: { a: 0, b: false }, missing: ["c"] });
});
