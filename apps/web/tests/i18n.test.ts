/// <reference types="bun" />

import { afterEach, describe, expect, it } from "bun:test";
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { i18n } from "../src/i18n";
import { LOCALES, matchLocale } from "../src/i18n/config";
import { dateFormat } from "../src/i18n/format";
import { resolveLocale } from "../src/i18n/locale";
import { reminderLabel } from "../src/lib/reminder";

const LOCALES_DIR = join(import.meta.dir, "../src/i18n/locales");

type Tree = { [key: string]: string | Tree };

function flatten(tree: Tree, prefix = ""): Map<string, string> {
    const entries = new Map<string, string>();
    for (const [key, value] of Object.entries(tree)) {
        if (typeof value === "string") entries.set(prefix + key, value);
        else for (const [k, v] of flatten(value, `${prefix}${key}.`)) entries.set(k, v);
    }
    return entries;
}

const variables = (text: string) => (text.match(/\{\{\s*\w+/g) ?? []).map((v) => v.replace(/\W/g, "")).sort();

async function catalog(locale: string, file: string) {
    const module: { default: Tree } = await import(join(LOCALES_DIR, locale, file));
    return flatten(module.default);
}

afterEach(async () => {
    await i18n.changeLanguage("pt-BR");
});

describe("matchLocale", () => {
    it("aceita variações regionais e recusa o que não existe", () => {
        expect(matchLocale("en-US")).toBe("en");
        expect(matchLocale("es_419")).toBe("es");
        expect(matchLocale("pt-PT")).toBe("pt-BR");
        expect(matchLocale("fr")).toBeNull();
        expect(matchLocale("")).toBeNull();
        expect(matchLocale(null)).toBeNull();
    });
});

describe("resolveLocale", () => {
    const pathname = "/inicio";

    it("segue a ordem escolha salva, navegador, português", () => {
        expect(resolveLocale({ pathname, stored: "en", browser: ["es"] })).toBe("en");
        expect(resolveLocale({ pathname, browser: ["fr-FR", "es-AR"] })).toBe("es");
        expect(resolveLocale({ pathname, browser: ["fr-FR"] })).toBe("pt-BR");
        expect(resolveLocale({ pathname })).toBe("pt-BR");
    });

    it("ignora valor desconhecido e passa para o próximo", () => {
        expect(resolveLocale({ pathname, stored: "xx", browser: ["en"] })).toBe("en");
    });

    it("mantém a entrada do paciente sempre em português", () => {
        expect(resolveLocale({ pathname: "/consulta/entrar/abc", stored: "es", browser: ["en"] })).toBe("pt-BR");
        expect(resolveLocale({ pathname: "/formulario/abc", stored: "es", browser: ["en"] })).toBe("pt-BR");
        expect(resolveLocale({ pathname: "/formularios", stored: "en" })).toBe("en");
        expect(resolveLocale({ pathname: "/consulta/123", stored: "en" })).toBe("en");
    });
});

describe("catálogos", () => {
    const files = readdirSync(join(LOCALES_DIR, "pt-BR"));

    for (const locale of LOCALES.filter((l) => l !== "pt-BR")) {
        for (const file of files) {
            it(`${locale}/${file} tem as mesmas chaves e variáveis do português, sem texto vazio`, async () => {
                const base = await catalog("pt-BR", file);
                const translated = await catalog(locale, file);
                expect([...translated.keys()].sort()).toEqual([...base.keys()].sort());
                for (const [key, text] of base) {
                    const other = translated.get(key)!;
                    expect(other.trim(), key).not.toBe("");
                    expect(variables(other), key).toEqual(variables(text));
                }
            });
        }
    }
});

describe("troca de idioma", () => {
    it("carrega o catálogo e aplica plural e datas do idioma", async () => {
        const options = { day: "numeric", month: "long" } as const;
        const date = new Date(2026, 2, 5);
        expect(dateFormat(options).format(date)).toBe("5 de março");

        await i18n.changeLanguage("en");
        expect(i18n.t("close")).toBe("Close");
        expect(reminderLabel(60)).toBe("1 hour before");
        expect(reminderLabel(1440)).toBe("24 hours before");
        expect(dateFormat(options).format(date)).toBe("5 March");

        await i18n.changeLanguage("es");
        expect(reminderLabel(30)).toBe("30 minutos antes");
        expect(dateFormat(options).format(date)).toBe("5 de marzo");
    });
});
