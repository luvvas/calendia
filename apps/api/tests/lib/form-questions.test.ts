/// <reference types="bun" />

import { describe, expect, test } from "bun:test";
import { CallLimiter } from "../../src/lib/call-limiter";
import { MAX_ANSWER_TEXT, checkAnswers, formInput, type FormQuestion } from "../../src/lib/form-questions";

const QUESTIONS: FormQuestion[] = [
    { id: "texto", type: "texto", label: "Como foi a semana?", required: true },
    { id: "escala", type: "escala", label: "Ansiedade", required: false },
    { id: "sim", type: "sim_nao", label: "Dormiu bem?", required: false },
    { id: "escolha", type: "escolha", label: "Humor", required: false, options: ["Bom", "Ruim"] },
];

describe("checkAnswers", () => {
    test("aceita respostas válidas, inclusive zero e não, e apara o texto", () => {
        expect(checkAnswers(QUESTIONS, { texto: "  Boa ", escala: 0, sim: false, escolha: "Ruim" })).toEqual({
            texto: "Boa",
            escala: 0,
            sim: false,
            escolha: "Ruim",
        });
        expect(checkAnswers(QUESTIONS, { texto: "Boa" })).toEqual({ texto: "Boa" });
    });

    test("zero e não respondem uma pergunta obrigatória", () => {
        const required = QUESTIONS.slice(1, 3).map((q) => ({ ...q, required: true }));
        expect(checkAnswers(required, { escala: 0, sim: false })).toEqual({ escala: 0, sim: false });
    });

    test.each([
        ["obrigatória ausente", {}],
        ["obrigatória só com espaços", { texto: "   " }],
        ["texto acima do limite", { texto: "a".repeat(MAX_ANSWER_TEXT + 1) }],
        ["escala acima de 10", { texto: "x", escala: 11 }],
        ["escala quebrada", { texto: "x", escala: 1.5 }],
        ["tipo trocado", { texto: "x", sim: "sim" }],
        ["opção inexistente", { texto: "x", escolha: "Ótimo" }],
        ["pergunta desconhecida", { texto: "x", outra: "y" }],
    ])("recusa %s", (_name, answers) => {
        expect(checkAnswers(QUESTIONS, answers as Record<string, string | number | boolean>)).toBeNull();
    });
});

describe("formInput", () => {
    const valid = { title: "Diário", questions: QUESTIONS };

    test("aceita os quatro tipos", () => {
        expect(formInput.safeParse(valid).success).toBe(true);
    });

    test.each([
        ["sem perguntas", { ...valid, questions: [] }],
        ["título vazio", { ...valid, title: "  " }],
        ["ids repetidos", { ...valid, questions: [QUESTIONS[0], QUESTIONS[0]] }],
        ["opções repetidas", { ...valid, questions: [{ ...QUESTIONS[3], options: ["Bom", "Bom "] }] }],
        ["uma opção só", { ...valid, questions: [{ ...QUESTIONS[3], options: ["Bom"] }] }],
        ["perguntas demais", { ...valid, questions: Array.from({ length: 51 }, (_, i) => ({ ...QUESTIONS[0], id: `q${i}` })) }],
    ])("recusa %s", (_name, input) => {
        expect(formInput.safeParse(input).success).toBe(false);
    });
});

test("CallLimiter conta por chave e libera quando a janela acaba", () => {
    const limiter = new CallLimiter(2, 1000);
    expect([limiter.allow("a", 0), limiter.allow("a", 1), limiter.allow("a", 2)]).toEqual([true, true, false]);
    expect(limiter.allow("b", 2)).toBe(true);
    expect(limiter.allow("a", 1000)).toBe(true);
});

test("CallLimiter tem teto de chaves e descarta a mais antiga", () => {
    const limiter = new CallLimiter(1, 1000, 2);
    for (const key of ["a", "b", "c"]) limiter.allow(key, 0);
    expect(limiter.size).toBe(2);
    expect(limiter.allow("c", 1)).toBe(false);
    expect(limiter.allow("a", 1)).toBe(true);
    limiter.allow("d", 2000);
    expect(limiter.size).toBe(1);
});
