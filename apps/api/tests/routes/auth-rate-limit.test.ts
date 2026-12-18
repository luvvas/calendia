/// <reference types="bun" />

import { describe, expect, test } from "bun:test";
import { Hono } from "hono";
import { registerAuthRateLimiters } from "../../src/lib/rate-limit";

function buildApp() {
    const app = new Hono();
    registerAuthRateLimiters(app);
    app.on(["POST", "GET"], "/api/auth/*", (c) => c.text("ok"));
    return app;
}

function post(app: Hono, path: string, ip: string) {
    return app.request(path, { method: "POST", headers: { "cf-connecting-ip": ip } });
}

async function statuses(app: Hono, path: string, ip: string, times: number) {
    const result: number[] = [];
    for (let i = 0; i < times; i++) result.push((await post(app, path, ip)).status);
    return result;
}

describe("rate limit das rotas de autenticação (issue #39)", () => {
    test("a 11ª tentativa de POST /api/auth/sign-in/email do mesmo IP retorna 429", async () => {
        const app = buildApp();
        const codes = await statuses(app, "/api/auth/sign-in/email", "203.0.113.1", 11);

        expect(codes.slice(0, 10)).toEqual(Array(10).fill(200));
        expect(codes[10]).toBe(429);
    });

    test("a 6ª chamada de POST /api/auth/request-password-reset do mesmo IP retorna 429", async () => {
        const app = buildApp();
        const codes = await statuses(app, "/api/auth/request-password-reset", "203.0.113.2", 6);

        expect(codes.slice(0, 5)).toEqual(Array(5).fill(200));
        expect(codes[5]).toBe(429);
    });

    test("forget-password e request-password-reset dividem o mesmo limite", async () => {
        const app = buildApp();
        const ip = "203.0.113.3";
        await statuses(app, "/api/auth/request-password-reset", ip, 3);
        await statuses(app, "/api/auth/forget-password", ip, 2);

        expect((await post(app, "/api/auth/forget-password", ip)).status).toBe(429);
    });

    test("a 11ª chamada de POST /api/auth/change-password do mesmo IP retorna 429", async () => {
        const app = buildApp();
        const codes = await statuses(app, "/api/auth/change-password", "203.0.113.6", 11);

        expect(codes.slice(0, 10)).toEqual(Array(10).fill(200));
        expect(codes[10]).toBe(429);
    });

    test("a 6ª chamada de POST /api/auth/change-email do mesmo IP retorna 429", async () => {
        const app = buildApp();
        const codes = await statuses(app, "/api/auth/change-email", "203.0.113.7", 6);

        expect(codes.slice(0, 5)).toEqual(Array(5).fill(200));
        expect(codes[5]).toBe(429);
    });

    test("o 429 responde JSON com code e mensagem em pt-BR, que o cliente do Better Auth lê", async () => {
        const app = buildApp();
        const ip = "203.0.113.8";
        await statuses(app, "/api/auth/sign-in/email", ip, 10);
        const blocked = await post(app, "/api/auth/sign-in/email", ip);

        expect(blocked.status).toBe(429);
        expect(blocked.headers.get("content-type")).toContain("application/json");
        expect(await blocked.json()).toEqual({
            code: "RATE_LIMITED",
            message: "Muitas tentativas de login. Tente novamente em 15 minutos.",
        });
    });

    test("GET /api/auth/get-session não conta no teto geral", async () => {
        const app = buildApp();
        const ip = "203.0.113.9";
        for (let i = 0; i < 50; i++) {
            const r = await app.request("/api/auth/get-session", { headers: { "cf-connecting-ip": ip } });
            expect(r.status).toBe(200);
        }
        const codes = await statuses(app, "/api/auth/sign-up/email", ip, 31);
        expect(codes.slice(0, 30)).toEqual(Array(30).fill(200));
        expect(codes[30]).toBe(429);
    });

    test("o limite é por IP: outro cliente segue liberado", async () => {
        const app = buildApp();
        await statuses(app, "/api/auth/sign-in/email", "203.0.113.4", 11);

        expect((await post(app, "/api/auth/sign-in/email", "203.0.113.5")).status).toBe(200);
    });
});
