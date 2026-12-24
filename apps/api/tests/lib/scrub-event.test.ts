import { describe, expect, it } from "bun:test";
import { readFileSync } from "node:fs";
import { scrubEvent, scrubText } from "../../src/lib/scrub-event";

describe("scrubText", () => {
    it("remove o código dos links secretos e mantém a rota", () => {
        expect(scrubText("https://x.com/formulario/SEGREDO")).toBe("https://x.com/formulario/[removido]");
        expect(scrubText("https://x.com/consulta/entrar/SEGREDO")).toBe("https://x.com/consulta/entrar/[removido]");
        expect(scrubText("GET /api/auth/reset-password/SEGREDO?callbackURL=%2Fa 500")).toBe(
            "GET /api/auth/reset-password/[removido] 500"
        );
        expect(scrubText("/api/storage/local-download/SEGREDO")).toBe("/api/storage/local-download/[removido]");
    });

    it("remove a query e o fragmento de qualquer endereço", () => {
        expect(scrubText("/redefinir-senha?token=SEGREDO")).toBe("/redefinir-senha");
        expect(scrubText("https://r2.dev/a.pdf?X-Amz-Signature=SEGREDO falhou")).toBe("https://r2.dev/a.pdf falhou");
        expect(scrubText("https://x.com/#SEGREDO")).toBe("https://x.com/");
        expect(scrubText("token=SEGREDO")).toBe("token=[removido]");
    });

    it("remove os valores de uma consulta que falhou e mantém o SQL", () => {
        expect(scrubText('Failed query: insert into "paciente" values ($1)\nparams: Ana,SEGREDO\nlinha')).toBe(
            'Failed query: insert into "paciente" values ($1)\nparams: [removido]'
        );
        expect(scrubText('invalid input syntax for type integer: "SEGREDO"')).toBe(
            "invalid input syntax for type integer: [removido]"
        );
    });

    it("remove o valor nos outros erros do Postgres", () => {
        for (const message of [
            'date/time field value out of range: "SEGREDO"',
            'value "SEGREDO" is out of range for type integer',
            'malformed array literal: "SEGREDO"',
        ]) {
            expect(scrubText(message)).not.toContain("SEGREDO");
        }
    });

    it("remove a query inteira quando o nome tem apóstrofo", () => {
        const input = encodeURIComponent(JSON.stringify({ nome: "Sant'Ana SEGREDO" }));
        expect(scrubText(`https://x.com/trpc/patient.list?batch=1&input=${input}`)).toBe("https://x.com/trpc/patient.list");
    });

    it("remove e-mail e nome de paciente no rótulo do botão clicado", () => {
        expect(scrubText("550 5.1.1 <ana.silva@exemplo.com.br>: Recipient rejected")).toBe(
            "550 5.1.1 <[removido]>: Recipient rejected"
        );
        expect(scrubText('div > button.p-1[aria-label="Remarcar Ana Silva"][type="button"]')).toBe(
            'div > button.p-1[aria-label][type="button"]'
        );
        expect(scrubText("/node_modules/react@19.2.0/index.js")).toBe("/node_modules/react@19.2.0/index.js");
    });

    it("não trava com texto feito para isso", () => {
        const start = performance.now();
        for (const part of ["/", "\n", "a@", "a.", "/a?", "token=", "invalid input syntax for ", '[title="', "malformed "]) {
            scrubText(part.repeat(200_000 / part.length));
        }
        expect(performance.now() - start).toBeLessThan(500);
    });

    it("não altera texto comum nem rotas sem segredo", () => {
        for (const text of ["Cannot read properties of undefined", "/consulta/123", "/pacientes/abc", "Tudo certo? Sim"]) {
            expect(scrubText(text)).toBe(text);
        }
    });
});

describe("scrubEvent", () => {
    it("limpa endereço, corpo, cabeçalhos, histórico, contexto e spans", () => {
        const event = scrubEvent({
            transaction: "GET /consulta/entrar/SEGREDO",
            request: {
                url: "https://x.com/redefinir-senha?token=SEGREDO",
                query_string: "token=SEGREDO",
                data: { texto: "SEGREDO" },
                headers: { Cookie: "SEGREDO", "x-forwarded-for": "SEGREDO", "cf-connecting-ip": "SEGREDO", Referer: "https://x.com/a?token=SEGREDO", "User-Agent": "teste" },
            },
            exception: { values: [{ type: "Error", value: "falhou\nparams: SEGREDO" }] },
            breadcrumbs: [{ data: { to: "/consulta/entrar/SEGREDO", arguments: ["/a?b=SEGREDO"] } }],
            contexts: { trace: { data: { "url.query": "?a=SEGREDO", "http.request.header.cookie": "SEGREDO", "http.client_ip": "SEGREDO", "network.peer.address": "SEGREDO" } } },
            spans: [{ description: "GET /trpc/x?input=SEGREDO", data: { "http.url": "http://x/y?z=SEGREDO" } }],
        });

        expect(JSON.stringify(event)).not.toContain("SEGREDO");
        expect(event.request.headers).toEqual({ Referer: "https://x.com/a", "User-Agent": "teste" } as never);
        expect(event.spans[0].description).toBe("GET /trpc/x");
    });

    it("aguenta referência circular", () => {
        const event: Record<string, unknown> = { message: "/a?b=SEGREDO" };
        event.self = event;
        expect(scrubEvent(event).message).toBe("/a");
    });

    it("web e API usam o mesmo filtro", () => {
        const read = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8");
        expect(read("../../../web/src/lib/scrub-event.ts")).toBe(read("../../src/lib/scrub-event.ts"));
    });
});
