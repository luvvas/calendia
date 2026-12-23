/// <reference types="bun" />

import { describe, expect, it, spyOn } from "bun:test";
import { strFromU8, unzipSync } from "fflate";
import { currentLocale } from "../src/i18n";
import { emailService } from "../src/services/email.service";
import { PASSWORD, app, authRequest, signUp, uniqueEmail, uniqueIp, type TestUser } from "./setup/helpers";

function getPatient(account: TestUser, acceptLanguage?: string) {
    const input = encodeURIComponent(JSON.stringify({ json: { id: "nao-existe" } }));
    return app.fetch(
        new Request(`http://localhost:3001/trpc/patient.getById?input=${input}`, {
            headers: { cookie: account.cookie, ...(acceptLanguage ? { "accept-language": acceptLanguage } : {}) },
        })
    );
}

async function errorMessage(response: Response) {
    const body = (await response.json()) as { error: { json: { message: string } } };
    return body.error.json.message;
}

describe("idioma da requisição", () => {
    it("responde o erro no idioma pedido pelo app e em português nos outros casos", async () => {
        const ana = await signUp();
        const [en, es, browser, none] = await Promise.all([
            getPatient(ana, "en"),
            getPatient(ana, "es"),
            getPatient(ana, "en-US,en;q=0.9"),
            getPatient(ana),
        ]);
        expect(await errorMessage(en)).toBe("Patient not found.");
        expect(await errorMessage(es)).toBe("Paciente no encontrado.");
        expect(await errorMessage(browser)).toBe("Paciente não encontrado.");
        expect(await errorMessage(none)).toBe("Paciente não encontrado.");
    });

    it("o link do paciente responde em português mesmo se o pedido vier em outro idioma", async () => {
        const input = encodeURIComponent(JSON.stringify({ json: { token: "nao-existe" } }));
        const response = await app.fetch(
            new Request(`http://localhost:3001/trpc/videoSession.validateToken?input=${input}`, {
                headers: { "accept-language": "es" },
            })
        );
        expect(await errorMessage(response)).toBe("Link inválido ou não encontrado.");
    });

    it("e-mails de conta saem no idioma em que a pessoa está usando o app", async () => {
        const ana = await signUp();
        const used: string[] = [];
        const spies = [
            spyOn(emailService, "sendPasswordReset").mockImplementation(async () => {
                used.push(`senha:${currentLocale()}`);
            }),
            spyOn(emailService, "sendEmailChangeVerification").mockImplementation(async () => {
                used.push(`confirmacao:${currentLocale()}`);
                return "sent";
            }),
            spyOn(emailService, "sendEmailChangeNotice").mockImplementation(async () => {
                used.push(`aviso:${currentLocale()}`);
                return "sent";
            }),
        ];
        try {
            await authRequest(
                "/api/auth/request-password-reset",
                { email: ana.email, redirectTo: "http://localhost:5173/redefinir-senha" },
                uniqueIp(),
                { "accept-language": "es" }
            );
            await authRequest(
                "/api/auth/change-email",
                { newEmail: uniqueEmail("novo"), currentPassword: PASSWORD, callbackURL: "http://localhost:5173/email-alterado" },
                uniqueIp(),
                { cookie: ana.cookie, "accept-language": "es" }
            );
            expect(used.sort()).toEqual(["aviso:es", "confirmacao:es", "senha:es"]);
        } finally {
            spies.forEach((spy) => spy.mockRestore());
        }
    });

    it("exportação traz as instruções no idioma do app, com os mesmos nomes de arquivo", async () => {
        const ana = await signUp();
        const response = await app.fetch(
            new Request("http://localhost:3001/api/account/export", {
                headers: { cookie: ana.cookie, "cf-connecting-ip": uniqueIp(), "accept-language": "en" },
            })
        );
        const files = unzipSync(new Uint8Array(await response.arrayBuffer()));
        expect(Object.keys(files).sort()).toEqual(["LEIA-ME.txt", "dados.json"]);
        expect(strFromU8(files["LEIA-ME.txt"])).toStartWith("Export of your Calendia data");
    });
});
