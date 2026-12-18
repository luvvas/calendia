/// <reference types="bun" />

import { describe, expect, test } from "bun:test";
import {
    ACCESS_THROTTLE_MS,
    AccessThrottle,
    accessLogCutoff,
    connectionInfo,
    normalizeTypedEmail,
    parsePort,
} from "../../src/lib/access-log";

describe("parsePort", () => {
    test("aceita portas válidas", () => {
        expect(parsePort("1")).toBe(1);
        expect(parsePort(" 51234 ")).toBe(51234);
        expect(parsePort("65535")).toBe(65535);
    });

    test("rejeita ausência, zero, fora da faixa e lixo", () => {
        expect(parsePort(null)).toBeNull();
        expect(parsePort("")).toBeNull();
        expect(parsePort("0")).toBeNull();
        expect(parsePort("65536")).toBeNull();
        expect(parsePort("80; drop")).toBeNull();
        expect(parsePort("-1")).toBeNull();
    });
});

describe("connectionInfo", () => {
    test("usa cf-connecting-ip antes de x-forwarded-for e guarda o IP inteiro", () => {
        const headers = new Headers({
            "cf-connecting-ip": "2804:14c:5b80:8b47:1d2e:3f4a:5b6c:7d8e",
            "x-forwarded-for": "198.51.100.7, 10.0.0.1",
            "user-agent": "Navegador",
        });
        expect(connectionInfo(headers)).toEqual({
            ip: "2804:14c:5b80:8b47:1d2e:3f4a:5b6c:7d8e",
            porta: null,
            userAgent: "Navegador",
        });
    });

    test("cai para o primeiro IP do x-forwarded-for", () => {
        expect(connectionInfo(new Headers({ "x-forwarded-for": "198.51.100.7, 10.0.0.1" })).ip).toBe("198.51.100.7");
    });

    test("porta só vem do header configurado", () => {
        const headers = new Headers({ "x-client-port": "40000" });
        expect(connectionInfo(headers).porta).toBeNull();
        expect(connectionInfo(headers, "x-client-port").porta).toBe(40000);
    });

    test("sem headers devolve tudo nulo e corta user-agent longo", () => {
        expect(connectionInfo(null)).toEqual({ ip: null, porta: null, userAgent: null });
        expect(connectionInfo(new Headers({ "user-agent": "a".repeat(2000) })).userAgent).toHaveLength(512);
    });
});

describe("normalizeTypedEmail", () => {
    test("normaliza e ignora o que não é texto", () => {
        expect(normalizeTypedEmail("  Ana@Teste.DEV ")).toBe("ana@teste.dev");
        expect(normalizeTypedEmail("   ")).toBeNull();
        expect(normalizeTypedEmail(undefined)).toBeNull();
        expect(normalizeTypedEmail({ email: "x" })).toBeNull();
    });
});

describe("accessLogCutoff", () => {
    test("volta 6 meses", () => {
        expect(accessLogCutoff(new Date("2027-08-15T12:00:00Z")).toISOString()).toBe("2027-02-15T12:00:00.000Z");
        expect(accessLogCutoff(new Date("2027-01-10T03:00:00Z")).toISOString()).toBe("2026-07-10T03:00:00.000Z");
    });
});

describe("AccessThrottle", () => {
    const t0 = new Date("2026-12-17T10:00:00Z");
    const at = (ms: number) => new Date(t0.getTime() + ms);

    test("um registro por sessão dentro da janela", () => {
        const throttle = new AccessThrottle();
        expect(throttle.shouldRecord("s1", t0)).toBe(true);
        expect(throttle.shouldRecord("s1", at(ACCESS_THROTTLE_MS - 1))).toBe(false);
        expect(throttle.shouldRecord("s2", at(1))).toBe(true);
        expect(throttle.shouldRecord("s1", at(ACCESS_THROTTLE_MS))).toBe(true);
    });

    test("login marca a sessão e logout esquece", () => {
        const throttle = new AccessThrottle();
        throttle.mark("s1", t0);
        expect(throttle.shouldRecord("s1", at(1000))).toBe(false);
        throttle.forget("s1");
        expect(throttle.shouldRecord("s1", at(2000))).toBe(true);
    });

    test("prune remove só as sessões fora da janela", () => {
        const throttle = new AccessThrottle();
        throttle.mark("velha", t0);
        throttle.mark("nova", at(ACCESS_THROTTLE_MS - 1000));
        throttle.prune(at(ACCESS_THROTTLE_MS));
        expect(throttle.size).toBe(1);
        expect(throttle.shouldRecord("nova", at(ACCESS_THROTTLE_MS))).toBe(false);
    });
});
