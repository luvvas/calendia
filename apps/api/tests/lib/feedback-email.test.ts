/// <reference types="bun" />

import { describe, expect, test } from "bun:test";
import { buildFeedback } from "../../src/services/email.service";

const base = {
    category: "nao_funciona",
    message: "O botão <Salvar>\nnão responde",
    page: "/pacientes",
    userName: "Ana Silva",
    userEmail: "ana@teste.dev",
};

describe("buildFeedback", () => {
    test("leva a captura como anexo, com o tipo da imagem", () => {
        const content = Buffer.from("imagem");
        const { attachments, text } = buildFeedback({
            ...base,
            screenshotBase64: `data:image/jpeg;base64,${content.toString("base64")}`,
        });
        expect(attachments).toEqual([{ filename: "captura.jpg", content, contentType: "image/jpeg" }]);
        expect(text).toContain("Captura de tela: em anexo");
    });

    test("sem captura não há anexo", () => {
        const { subject, text, attachments } = buildFeedback(base);
        expect(subject).toBe("Feedback: Não funciona (Ana Silva)");
        expect(attachments).toEqual([]);
        expect(text).toContain("Tela: /pacientes");
        expect(text).toContain("Ana Silva <ana@teste.dev>");
        expect(text).toContain("Captura de tela: não enviada");
    });

    test("escapa o HTML e tira quebras de linha do assunto", () => {
        const { subject, html } = buildFeedback({ ...base, userName: "Ana\r\nBcc: outra@teste.dev" });
        expect(subject).not.toMatch(/[\r\n]/);
        expect(html).toContain("&lt;Salvar&gt;");
        expect(html).not.toContain("<Salvar>");
    });
});
