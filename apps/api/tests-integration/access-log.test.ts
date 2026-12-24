/// <reference types="bun" />

import { afterEach, describe, expect, it } from "bun:test";
import { and, eq, inArray } from "drizzle-orm";
import { appAccessLog, session } from "../src/db/schema";
import { appRouter } from "../src/routes/router";
import { createContext } from "../src/trpc/context";
import { accessLogService } from "../src/services/access-log.service";
import { ACCESS_THROTTLE_MS } from "../src/lib/access-log";
import {
    PASSWORD,
    authRequest,
    callerForCookie,
    cookieFrom,
    db,
    signUp,
    uniqueEmail,
    uniqueIp,
} from "./setup/helpers";

const originalWrite = accessLogService.write;
const originalPortHeader = process.env.ACCESS_LOG_PORT_HEADER;

afterEach(() => {
    accessLogService.write = originalWrite;
    if (originalPortHeader === undefined) delete process.env.ACCESS_LOG_PORT_HEADER;
    else process.env.ACCESS_LOG_PORT_HEADER = originalPortHeader;
});

async function logsOf(userId: string) {
    return db.select().from(appAccessLog).where(eq(appAccessLog.userId, userId)).orderBy(appAccessLog.createdAt);
}

async function sessionIdOf(cookie: string) {
    const context = await createContext({ headers: new Headers({ cookie }) });
    return context.session!.session.id;
}

function trpcHeaders(cookie: string, ip: string) {
    return new Headers({ cookie, "cf-connecting-ip": ip, "user-agent": "Navegador Teste/1.0" });
}

describe("registro de acesso (Marco Civil, art. 15)", () => {
    it("login grava evento com IP, user-agent e data, sem senha nem token", async () => {
        const ana = await signUp();
        const ip = uniqueIp();
        const before = new Date();
        const response = await authRequest("/api/auth/sign-in/email", { email: ana.email, password: PASSWORD }, ip, {
            "user-agent": "Navegador Teste/1.0",
        });
        expect(response.status).toBe(200);

        const logins = (await logsOf(ana.id)).filter((r) => r.event === "login" && r.ip === ip);
        expect(logins).toHaveLength(1);
        expect(logins[0].userAgent).toBe("Navegador Teste/1.0");
        expect(logins[0].porta).toBeNull();
        expect(logins[0].email).toBeNull();
        expect(logins[0].createdAt.getTime()).toBeGreaterThanOrEqual(before.getTime() - 1000);

        const serialized = JSON.stringify(logins[0]);
        expect(serialized).not.toContain(PASSWORD);
        const sessions = await db.select({ token: session.token }).from(session).where(eq(session.userId, ana.id));
        expect(sessions.length).toBeGreaterThan(0);
        for (const { token } of sessions) expect(serialized).not.toContain(token);
    });

    it("cadastro abre sessão e conta como login", async () => {
        const ana = await signUp();
        const rows = await logsOf(ana.id);
        expect(rows.map((r) => r.event)).toEqual(["login"]);
        expect(rows[0].ip).toMatch(/^10\./);
    });

    it("login com senha errada grava login_falhou com o e-mail digitado e sem usuário", async () => {
        const ana = await signUp();
        const ip = uniqueIp();
        const typed = ana.email.toUpperCase();
        const response = await authRequest("/api/auth/sign-in/email", { email: typed, password: "errada-123456" }, ip);
        expect(response.status).toBe(401);

        const rows = await db.select().from(appAccessLog).where(eq(appAccessLog.ip, ip));
        expect(rows).toHaveLength(1);
        expect(rows[0].event).toBe("login_falhou");
        expect(rows[0].userId).toBeNull();
        expect(rows[0].email).toBe(ana.email.toLowerCase());
        expect(JSON.stringify(rows[0])).not.toContain("errada-123456");
    });

    it("login com e-mail inexistente também grava login_falhou", async () => {
        const ip = uniqueIp();
        const email = uniqueEmail("ninguem");
        await authRequest("/api/auth/sign-in/email", { email, password: "qualquer-123456" }, ip);
        const rows = await db.select().from(appAccessLog).where(eq(appAccessLog.ip, ip));
        expect(rows.map((r) => [r.event, r.email])).toEqual([["login_falhou", email]]);
    });

    it("logout grava evento com IP", async () => {
        const ana = await signUp();
        const ip = uniqueIp();
        const out = await authRequest("/api/auth/sign-out", {}, ip, { cookie: ana.cookie });
        expect(out.status).toBe(200);
        const logouts = (await logsOf(ana.id)).filter((r) => r.event === "logout");
        expect(logouts).toHaveLength(1);
        expect(logouts[0].ip).toBe(ip);
    });

    it("acesso grava um registro por sessão a cada 30 minutos", async () => {
        const ana = await signUp();
        const signIn = await authRequest("/api/auth/sign-in/email", { email: ana.email, password: PASSWORD });
        const cookie = cookieFrom(signIn);
        const ip = uniqueIp();

        const sessionId = await sessionIdOf(cookie);
        const later = new Date(Date.now() + ACCESS_THROTTLE_MS + 1000);
        await accessLogService.recordAccess({ sessionId, userId: ana.id, headers: trpcHeaders(cookie, ip) }, later);
        for (let i = 0; i < 5; i++) {
            await accessLogService.recordAccess(
                { sessionId, userId: ana.id, headers: trpcHeaders(cookie, ip) },
                new Date(later.getTime() + i * 60_000)
            );
        }
        let acessos = (await logsOf(ana.id)).filter((r) => r.event === "acesso");
        expect(acessos).toHaveLength(1);
        expect(acessos[0].ip).toBe(ip);
        expect(acessos[0].userAgent).toBe("Navegador Teste/1.0");

        await accessLogService.recordAccess(
            { sessionId, userId: ana.id, headers: trpcHeaders(cookie, ip) },
            new Date(later.getTime() + ACCESS_THROTTLE_MS)
        );
        acessos = (await logsOf(ana.id)).filter((r) => r.event === "acesso");
        expect(acessos).toHaveLength(2);
    });

    it("requisições tRPC logo após o login não repetem o registro a cada chamada", async () => {
        const ana = await signUp();
        const ip = uniqueIp();
        for (let i = 0; i < 5; i++) {
            const context = await createContext({ headers: trpcHeaders(ana.cookie, ip) });
            expect(context.session?.user.id).toBe(ana.id);
        }
        const events = (await logsOf(ana.id)).map((r) => r.event);
        expect(events).toEqual(["login"]);
    });

    it("porta de origem é lida só do header configurado e validada", async () => {
        const ana = await signUp();
        process.env.ACCESS_LOG_PORT_HEADER = "X-Client-Port";
        const ip = uniqueIp();
        await authRequest("/api/auth/sign-in/email", { email: ana.email, password: PASSWORD }, ip, { "x-client-port": "51234" });
        delete process.env.ACCESS_LOG_PORT_HEADER;
        const ip2 = uniqueIp();
        await authRequest("/api/auth/sign-in/email", { email: ana.email, password: PASSWORD }, ip2, { "x-client-port": "51235" });

        const rows = await logsOf(ana.id);
        expect(rows.find((r) => r.ip === ip)?.porta).toBe(51234);
        expect(rows.find((r) => r.ip === ip2)?.porta).toBeNull();
    });

    it("excluir a conta não apaga os registros de acesso", async () => {
        const ana = await signUp();
        await authRequest("/api/auth/sign-out", {}, uniqueIp(), { cookie: ana.cookie });
        const signIn = await authRequest("/api/auth/sign-in/email", { email: ana.email, password: PASSWORD });
        const caller = await callerForCookie(cookieFrom(signIn));
        const before = await logsOf(ana.id);
        expect(before.length).toBeGreaterThanOrEqual(3);

        await caller.psychologist.deleteAccount();

        const after = await logsOf(ana.id);
        expect(after.map((r) => r.id)).toEqual(before.map((r) => r.id));
    });

    it("limpeza apaga só os registros com mais de 6 meses", async () => {
        const now = new Date("2027-08-15T12:00:00Z");
        const userId = `limpeza-${crypto.randomUUID()}`;
        const at = (iso: string) => ({
            id: crypto.randomUUID(),
            userId,
            event: "acesso" as const,
            ip: "203.0.113.10",
            createdAt: new Date(iso),
        });
        const old = [at("2027-01-01T00:00:00Z"), at("2027-02-15T11:59:59Z")];
        const kept = [at("2027-02-15T12:00:01Z"), at("2027-08-01T00:00:00Z")];
        await db.insert(appAccessLog).values([...old, ...kept]);

        const result = await accessLogService.runCleanup(now);
        expect(result.locked).toBe(true);
        expect(result.deleted).toBeGreaterThanOrEqual(old.length);

        const remaining = await db
            .select({ id: appAccessLog.id })
            .from(appAccessLog)
            .where(and(eq(appAccessLog.userId, userId), inArray(appAccessLog.id, [...old, ...kept].map((r) => r.id))));
        expect(remaining.map((r) => r.id).sort()).toEqual(kept.map((r) => r.id).sort());
    });

    it("falha ao gravar o registro não derruba login, logout nem requisições", async () => {
        const ana = await signUp();
        accessLogService.write = async () => {
            throw new Error("banco fora do ar");
        };

        const ok = await authRequest("/api/auth/sign-in/email", { email: ana.email, password: PASSWORD });
        expect(ok.status).toBe(200);
        const cookie = cookieFrom(ok);
        const caller = await callerForCookie(cookie);
        expect((await caller.psychologist.me())?.id).toBe(ana.id);

        const wrong = await authRequest("/api/auth/sign-in/email", { email: ana.email, password: "errada-123456" });
        expect(wrong.status).toBe(401);

        const out = await authRequest("/api/auth/sign-out", {}, uniqueIp(), { cookie });
        expect(out.status).toBe(200);
    });

    it("nenhuma procedure do app expõe o registro", () => {
        const names = Object.keys(appRouter._def.procedures);
        expect(names.length).toBeGreaterThan(0);
        expect(names.filter((n) => /access|acesso/i.test(n))).toEqual(["clinicalAccessLog.list"]);
    });
});
