/// <reference types="bun" />

import { describe, expect, test } from "bun:test";
import { currentLocale, runWithLocale, t } from "../../src/i18n";
import { LOCALES, toLocale } from "../../src/i18n/config";
import en from "../../src/i18n/locales/en";
import es from "../../src/i18n/locales/es";
import ptBR from "../../src/i18n/locales/pt-BR";
import { workScheduleSchema } from "../../src/lib/work-schedule";
import { buildEmailChangeNotice, buildEmailChangeVerification, buildSessionReminder } from "../../src/services/email.service";

type Tree = { [key: string]: string | Tree };

function flatten(tree: Tree, prefix = ""): [string, string][] {
    return Object.entries(tree).flatMap(([key, value]) =>
        typeof value === "string" ? [[prefix + key, value] as [string, string]] : flatten(value, `${prefix}${key}.`)
    );
}

const variables = (text: string) => (text.match(/\{\{\w+\}\}/g) ?? []).sort();

describe("idioma da requisição", () => {
    test("só aceita os idiomas do app; o cabeçalho padrão do navegador cai em português", () => {
        expect(LOCALES.map((locale) => toLocale(locale))).toEqual([...LOCALES]);
        expect(toLocale("en-US,en;q=0.9,pt;q=0.8")).toBe("pt-BR");
        expect(toLocale("fr")).toBe("pt-BR");
        expect(toLocale(undefined)).toBe("pt-BR");
    });

    test("fora de uma requisição responde em português", () => {
        expect(currentLocale()).toBe("pt-BR");
        expect(t("notFound.patient")).toBe("Paciente não encontrado.");
    });

    test("requisições simultâneas não misturam idiomas", async () => {
        const read = (locale: (typeof LOCALES)[number], delay: number) =>
            runWithLocale(locale, async () => {
                await Bun.sleep(delay);
                return t("notFound.patient");
            });
        expect(await Promise.all([read("en", 15), read("es", 5), read("pt-BR", 10)])).toEqual([
            "Patient not found.",
            "Paciente no encontrado.",
            "Paciente não encontrado.",
        ]);
    });

    test("valida com a mensagem do idioma no momento do uso, não do import", () => {
        const invalid = { sessionMinutes: 50, bufferMinutes: 10, days: Array(7).fill([{ start: "12:00", end: "08:00" }]) };
        const message = () => workScheduleSchema.safeParse(invalid).error?.issues[0].message;
        expect(message()).toBe("O fim do turno deve ser depois do início");
        expect(runWithLocale("en", message)).toBe("The shift must end after it starts");
    });

    test("plural e variáveis", () => {
        const one = { count: 1, dates: "05/01" };
        const two = { count: 2, dates: "05/01, 12/01" };
        expect(t("appointment.roomBusyDates", one)).toContain("em 1 data (05/01)");
        expect(t("appointment.roomBusyDates", two)).toContain("em 2 datas (05/01, 12/01)");
        expect(runWithLocale("en", () => t("appointment.roomBusyDates", two))).toContain("on 2 dates");
    });

    test("nome digitado não é interpretado como tradução", () => {
        const who = "$t(notFound.patient) {{start}}";
        expect(t("appointment.roomConflict", { start: "10:00", end: "11:00", who })).toContain("$t(notFound.patient)");
    });
});

describe("catálogos da API", () => {
    const base = flatten(ptBR);
    for (const [name, catalog] of Object.entries({ en, es })) {
        test(`${name} tem as mesmas chaves e variáveis do português`, () => {
            const translated = new Map(flatten(catalog));
            expect([...translated.keys()].sort()).toEqual(base.map(([key]) => key).sort());
            for (const [key, text] of base) {
                expect(translated.get(key)!.trim(), key).not.toBe("");
                expect(variables(translated.get(key)!), key).toEqual(variables(text));
            }
        });
    }
});

describe("e-mails", () => {
    test("e-mails de conta seguem o idioma e continuam escapando o endereço", () => {
        const verification = runWithLocale("en", () => buildEmailChangeVerification("<b>@x.dev", "https://x.dev/?a=1&b=2"));
        expect(verification.subject).toBe("Confirm your new email — Calendia");
        expect(verification.html).toContain("<strong>&lt;b&gt;@x.dev</strong>");
        expect(verification.html).not.toContain("<b>@x.dev");
        expect(runWithLocale("es", () => buildEmailChangeNotice("a@x.dev")).text).toContain("Si no fuiste tú");
    });

    test("o lembrete do paciente é sempre em português", () => {
        const reminder = {
            to: "p@x.dev",
            psychologistName: "Ana",
            startsAt: new Date("2026-12-28T13:00:00Z"),
            sessionType: "online",
            meetingUrl: null,
        };
        expect(runWithLocale("en", () => buildSessionReminder(reminder))).toEqual(buildSessionReminder(reminder));
        expect(buildSessionReminder(reminder).subject).toBe("Lembrete: sessão com Ana em 28/12 às 10:00");
    });
});
