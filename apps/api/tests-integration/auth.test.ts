/// <reference types="bun" />

import { describe, expect, it } from "bun:test";
import { createAuthClient } from "better-auth/client";
import {
    PASSWORD,
    app,
    anonymousCaller,
    authRequest,
    callerForCookie,
    cookieFrom,
    expectTrpcError,
    signUp,
    uniqueEmail,
    uniqueIp,
} from "./setup/helpers";

describe("auth real (Better Auth + Postgres)", () => {
    it("cadastro cria sessão e me devolve a própria psicóloga", async () => {
        const ana = await signUp("Ana Cadastro");
        const me = await ana.caller.psychologist.me();
        expect(me?.id).toBe(ana.id);
        expect(me?.email).toBe(ana.email);
        expect(me?.crp).toBe("06/123456");
    });

    it("login com senha certa abre sessão e com senha errada não", async () => {
        const ana = await signUp();
        const ok = await authRequest("/api/auth/sign-in/email", { email: ana.email, password: PASSWORD });
        expect(ok.status).toBe(200);
        const caller = await callerForCookie(cookieFrom(ok));
        expect((await caller.psychologist.me())?.id).toBe(ana.id);

        const wrong = await authRequest("/api/auth/sign-in/email", { email: ana.email, password: "errada-123456" });
        expect(wrong.status).toBe(401);
    });

    it("e-mail duplicado não cria segunda conta", async () => {
        const email = uniqueEmail();
        const body = { name: "Dup", email, password: PASSWORD };
        expect((await authRequest("/api/auth/sign-up/email", body)).status).toBe(200);
        expect((await authRequest("/api/auth/sign-up/email", body)).status).not.toBe(200);
    });

    it("procedure protegida sem sessão responde UNAUTHORIZED", async () => {
        const anon = await anonymousCaller();
        await expectTrpcError(anon.patient.list(), "UNAUTHORIZED");
        await expectTrpcError(anon.psychologist.me(), "UNAUTHORIZED");
    });

    it("cookie inválido não autentica", async () => {
        const caller = await callerForCookie("better-auth.session_token=forjado.assinatura");
        await expectTrpcError(caller.patient.list(), "UNAUTHORIZED");
    });

    it("sessão encerrada no sign-out deixa de valer", async () => {
        const ana = await signUp();
        const out = await authRequest("/api/auth/sign-out", {}, uniqueIp(), { cookie: ana.cookie });
        expect(out.status).toBe(200);
        const caller = await callerForCookie(ana.cookie);
        await expectTrpcError(caller.patient.list(), "UNAUTHORIZED");
    });
});

describe("rate limit das rotas de auth", () => {
    it("bloqueia o 11º sign-in do mesmo IP em 15 minutos", async () => {
        const ip = uniqueIp();
        const statuses: number[] = [];
        for (let i = 0; i < 11; i++) {
            const r = await authRequest("/api/auth/sign-in/email", { email: "ninguem@teste.dev", password: "x-123456789" }, ip);
            statuses.push(r.status);
        }
        expect(statuses.slice(0, 10).every((s) => s !== 429)).toBe(true);
        expect(statuses[10]).toBe(429);
    });

    it("o limite é por IP: outro IP continua passando", async () => {
        const ip = uniqueIp();
        for (let i = 0; i < 10; i++) {
            await authRequest("/api/auth/sign-in/email", { email: "ninguem@teste.dev", password: "x-123456789" }, ip);
        }
        const blocked = await authRequest("/api/auth/sign-in/email", { email: "ninguem@teste.dev", password: "x-123456789" }, ip);
        const other = await authRequest("/api/auth/sign-in/email", { email: "ninguem@teste.dev", password: "x-123456789" });
        expect(blocked.status).toBe(429);
        expect(other.status).not.toBe(429);
    });

    it("bloqueia a 6ª solicitação de redefinição de senha em 1 hora", async () => {
        const ip = uniqueIp();
        const statuses: number[] = [];
        for (let i = 0; i < 6; i++) {
            const r = await authRequest(
                "/api/auth/request-password-reset",
                { email: "ninguem@teste.dev", redirectTo: "http://localhost:5173/redefinir-senha" },
                ip
            );
            statuses.push(r.status);
        }
        expect(statuses.slice(0, 5).every((s) => s !== 429)).toBe(true);
        expect(statuses[5]).toBe(429);
    });

    it("teto geral de 30 requisições em /api/auth/* por IP", async () => {
        const ip = uniqueIp();
        let last = 0;
        for (let i = 0; i < 31; i++) {
            const r = await authRequest("/api/auth/sign-up/email", { name: "X", email: uniqueEmail("rl"), password: PASSWORD }, ip);
            last = r.status;
        }
        expect(last).toBe(429);
    });

    it("alterar senha exige a senha atual e passa a valer no login", async () => {
        const ana = await signUp();
        const novaSenha = "Nova@Senha456";

        const errada = await authRequest(
            "/api/auth/change-password",
            { currentPassword: "errada-123456", newPassword: novaSenha },
            uniqueIp(),
            { cookie: ana.cookie },
        );
        expect(errada.status).toBe(400);
        expect((await errada.json()).code).toBe("INVALID_PASSWORD");

        const curta = await authRequest(
            "/api/auth/change-password",
            { currentPassword: PASSWORD, newPassword: "1234567" },
            uniqueIp(),
            { cookie: ana.cookie },
        );
        expect(curta.status).toBe(400);
        expect((await curta.json()).code).toBe("PASSWORD_TOO_SHORT");

        const ok = await authRequest(
            "/api/auth/change-password",
            { currentPassword: PASSWORD, newPassword: novaSenha },
            uniqueIp(),
            { cookie: ana.cookie },
        );
        expect(ok.status).toBe(200);

        const antiga = await authRequest("/api/auth/sign-in/email", { email: ana.email, password: PASSWORD });
        expect(antiga.status).toBe(401);
        const nova = await authRequest("/api/auth/sign-in/email", { email: ana.email, password: novaSenha });
        expect(nova.status).toBe(200);
    });

    it("alterar senha sem sessão responde 401", async () => {
        const r = await authRequest("/api/auth/change-password", { currentPassword: PASSWORD, newPassword: "Nova@Senha456" });
        expect(r.status).toBe(401);
    });

    it("alterar senha com revokeOtherSessions derruba as outras sessões e mantém a atual com cookie novo", async () => {
        const ana = await signUp();
        const outroAparelho = cookieFrom(
            await authRequest("/api/auth/sign-in/email", { email: ana.email, password: PASSWORD }),
        );

        const ok = await authRequest(
            "/api/auth/change-password",
            { currentPassword: PASSWORD, newPassword: "Nova@Senha456", revokeOtherSessions: true },
            uniqueIp(),
            { cookie: ana.cookie },
        );
        expect(ok.status).toBe(200);

        await expectTrpcError((await callerForCookie(outroAparelho)).patient.list(), "UNAUTHORIZED");
        await expectTrpcError((await callerForCookie(ana.cookie)).patient.list(), "UNAUTHORIZED");
        const atual = await callerForCookie(cookieFrom(ok));
        expect((await atual.psychologist.me())?.id).toBe(ana.id);
    });

    it("alterar senha sem revokeOtherSessions mantém as outras sessões", async () => {
        const ana = await signUp();
        const outroAparelho = cookieFrom(
            await authRequest("/api/auth/sign-in/email", { email: ana.email, password: PASSWORD }),
        );

        const ok = await authRequest(
            "/api/auth/change-password",
            { currentPassword: PASSWORD, newPassword: "Nova@Senha456", revokeOtherSessions: false },
            uniqueIp(),
            { cookie: ana.cookie },
        );
        expect(ok.status).toBe(200);

        expect((await (await callerForCookie(outroAparelho)).psychologist.me())?.id).toBe(ana.id);
        expect((await (await callerForCookie(ana.cookie)).psychologist.me())?.id).toBe(ana.id);
    });

    it("o cliente do Better Auth recebe a mensagem do 429 em pt-BR, não o erro de senha", async () => {
        const ana = await signUp();
        const ip = uniqueIp();
        const client = createAuthClient({
            baseURL: "http://localhost:3001",
            fetchOptions: {
                customFetchImpl: (input, init) => {
                    const request = new Request(input, init);
                    request.headers.set("cf-connecting-ip", ip);
                    request.headers.set("origin", "http://localhost:5173");
                    return app.fetch(request);
                },
            },
        });

        for (let i = 0; i < 10; i++) {
            await client.signIn.email({ email: ana.email, password: "errada-123456" });
        }
        const { error } = await client.signIn.email({ email: ana.email, password: PASSWORD });
        expect(error?.status).toBe(429);
        expect(error?.message).toBe("Muitas tentativas de login. Tente novamente em 15 minutos.");
        expect((error as { code?: string } | null)?.code).toBe("RATE_LIMITED");
    });
});
