/// <reference types="bun" />

import { afterEach, describe, expect, it, spyOn } from "bun:test";
import { emailService } from "../src/services/email.service";
import { PASSWORD, app, authRequest, callerForCookie, cookieFrom, signUp, uniqueEmail, uniqueIp, type TestUser } from "./setup/helpers";

const CALLBACK = "http://localhost:5173/email-alterado";

function spyEmails() {
    const verification = spyOn(emailService, "sendEmailChangeVerification").mockImplementation(async () => "sent");
    const notice = spyOn(emailService, "sendEmailChangeNotice").mockImplementation(async () => "sent");
    return { verification, notice };
}

afterEach(() => {
    (emailService.sendEmailChangeVerification as unknown as { mockRestore?: () => void }).mockRestore?.();
    (emailService.sendEmailChangeNotice as unknown as { mockRestore?: () => void }).mockRestore?.();
});

function requestChange(user: TestUser, body: Record<string, unknown>) {
    return authRequest("/api/auth/change-email", { callbackURL: CALLBACK, ...body }, uniqueIp(), { cookie: user.cookie });
}

function openLink(url: string, cookie?: string) {
    return app.fetch(new Request(url, { headers: { "cf-connecting-ip": uniqueIp(), ...(cookie ? { cookie } : {}) } }));
}

describe("troca de e-mail da psicóloga", () => {
    it("pede a senha atual: sem ela ou errada, nada é enviado", async () => {
        const { verification, notice } = spyEmails();
        const ana = await signUp();

        const semSenha = await requestChange(ana, { newEmail: uniqueEmail("novo") });
        expect(semSenha.status).toBe(400);
        expect((await semSenha.json()).code).toBe("INVALID_PASSWORD");

        const errada = await requestChange(ana, { newEmail: uniqueEmail("novo"), currentPassword: "errada-123456" });
        expect(errada.status).toBe(400);
        expect((await errada.json()).code).toBe("INVALID_PASSWORD");

        expect(verification).not.toHaveBeenCalled();
        expect(notice).not.toHaveBeenCalled();
    });

    it("sem sessão responde 401", async () => {
        const r = await authRequest("/api/auth/change-email", { newEmail: uniqueEmail("novo"), currentPassword: PASSWORD });
        expect(r.status).toBe(401);
    });

    it("manda o link para o novo endereço, avisa o atual e só troca depois da confirmação", async () => {
        const { verification, notice } = spyEmails();
        const ana = await signUp();
        const novo = uniqueEmail("novo");

        const r = await requestChange(ana, { newEmail: novo.toUpperCase(), currentPassword: PASSWORD });
        expect(r.status).toBe(200);

        expect(verification).toHaveBeenCalledTimes(1);
        const [destino, url] = verification.mock.calls[0];
        expect(destino).toBe(novo);
        expect(notice).toHaveBeenCalledWith(ana.email, novo);

        const antesDeConfirmar = await authRequest("/api/auth/sign-in/email", { email: ana.email, password: PASSWORD });
        expect(antesDeConfirmar.status).toBe(200);

        const confirmado = await openLink(url);
        expect(confirmado.status).toBe(302);
        expect(confirmado.headers.get("location")).toBe(CALLBACK);

        const loginAntigo = await authRequest("/api/auth/sign-in/email", { email: ana.email, password: PASSWORD });
        expect(loginAntigo.status).toBe(401);
        const loginNovo = await authRequest("/api/auth/sign-in/email", { email: novo, password: PASSWORD });
        expect(loginNovo.status).toBe(200);

        const me = await (await callerForCookie(ana.cookie)).psychologist.me();
        expect(me?.email).toBe(novo);
    });

    it("o link vale uma vez só", async () => {
        const { verification } = spyEmails();
        const ana = await signUp();
        await requestChange(ana, { newEmail: uniqueEmail("novo"), currentPassword: PASSWORD });
        const [, url] = verification.mock.calls[0];

        expect((await openLink(url)).headers.get("location")).toBe(CALLBACK);
        const reuso = await openLink(url);
        expect(reuso.status).toBe(302);
        expect(reuso.headers.get("location")).toBe(`${CALLBACK}?error=USER_NOT_FOUND`);
    });

    it("link aberto logado em outra conta não troca nada", async () => {
        const { verification } = spyEmails();
        const ana = await signUp();
        const bia = await signUp("Bia Outra Conta");
        await requestChange(ana, { newEmail: uniqueEmail("novo"), currentPassword: PASSWORD });
        const [, url] = verification.mock.calls[0];

        const r = await openLink(url, bia.cookie);
        expect(r.headers.get("location")).toBe(`${CALLBACK}?error=INVALID_USER`);
        expect((await authRequest("/api/auth/sign-in/email", { email: ana.email, password: PASSWORD })).status).toBe(200);
    });

    it("e-mail já usado por outra conta responde EMAIL_IN_USE, sem link nem aviso", async () => {
        const { verification, notice } = spyEmails();
        const ana = await signUp();
        const bia = await signUp("Bia Dona Do Email");

        const r = await requestChange(ana, { newEmail: ` ${bia.email.toUpperCase()} `, currentPassword: PASSWORD });
        expect(r.status).toBe(400);
        expect((await r.json()).code).toBe("EMAIL_IN_USE");
        expect(verification).not.toHaveBeenCalled();
        expect(notice).not.toHaveBeenCalled();
        expect((await authRequest("/api/auth/sign-in/email", { email: ana.email, password: PASSWORD })).status).toBe(200);
    });

    it("com a senha errada, e-mail em uso não é revelado", async () => {
        spyEmails();
        const ana = await signUp();
        const bia = await signUp("Bia Dona Do Email");

        const r = await requestChange(ana, { newEmail: bia.email, currentPassword: "errada-123456" });
        expect(r.status).toBe(400);
        expect((await r.json()).code).toBe("INVALID_PASSWORD");
    });

    it("o mesmo e-mail de hoje é recusado", async () => {
        const { verification, notice } = spyEmails();
        const ana = await signUp();
        const r = await requestChange(ana, { newEmail: ana.email, currentPassword: PASSWORD });
        expect(r.status).toBe(400);
        expect(verification).not.toHaveBeenCalled();
        expect(notice).not.toHaveBeenCalled();
    });

    it("a rota avulsa de reenvio de verificação está desligada", async () => {
        const { verification } = spyEmails();
        const ana = await signUp();
        const r = await authRequest("/api/auth/send-verification-email", { email: ana.email }, uniqueIp(), { cookie: ana.cookie });
        expect(r.status).toBe(404);
        expect(verification).not.toHaveBeenCalled();
    });

    it("confirmar sem estar logada abre sessão na conta certa", async () => {
        const { verification } = spyEmails();
        const ana = await signUp();
        const novo = uniqueEmail("novo");
        await requestChange(ana, { newEmail: novo, currentPassword: PASSWORD });
        const [, url] = verification.mock.calls[0];

        const r = await openLink(url);
        const me = await (await callerForCookie(cookieFrom(r))).psychologist.me();
        expect(me?.id).toBe(ana.id);
        expect(me?.email).toBe(novo);
    });
});
