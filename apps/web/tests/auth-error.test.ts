/// <reference types="bun" />

import { describe, expect, it } from "bun:test";
import { authErrorMessage } from "../src/features/auth/error-message";
import { i18n } from "../src/i18n";

const t = i18n.getFixedT("pt-BR", "auth");
const fallback = "Não foi possível entrar agora.";

describe("authErrorMessage", () => {
    it("traduz os códigos conhecidos em vez de mostrar o texto da biblioteca", () => {
        const error = { code: "INVALID_EMAIL_OR_PASSWORD", message: "Invalid email or password", status: 401 };
        expect(authErrorMessage(t, error, fallback)).toBe("Email ou senha incorretos. Tente novamente.");
    });

    it("mostra a mensagem que a API já traduziu", () => {
        const error = { code: "BETA_INVITE_REQUIRED", message: "Só para convidados.", status: 403 };
        expect(authErrorMessage(t, error, fallback)).toBe("Só para convidados.");
    });

    it("não culpa a senha quando o servidor falha", () => {
        expect(authErrorMessage(t, { status: 500 }, fallback)).toBe(fallback);
        expect(authErrorMessage(t, { status: 429 }, fallback)).toBe("Muitas requisições. Tente novamente em instantes.");
    });
});
