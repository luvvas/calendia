import { AsyncLocalStorage } from "node:async_hooks";
import i18next from "i18next";
import { DEFAULT_LOCALE, LOCALES, type Locale } from "./config";
import en from "./locales/en";
import es from "./locales/es";
import ptBR from "./locales/pt-BR";
import type { Translate } from "./types";

const localeStore = new AsyncLocalStorage<Locale>();
const i18n = i18next.createInstance();

void i18n.init({
    lng: DEFAULT_LOCALE,
    fallbackLng: DEFAULT_LOCALE,
    supportedLngs: [...LOCALES],
    resources: {
        "pt-BR": { translation: ptBR },
        en: { translation: en },
        es: { translation: es },
    },
    initAsync: false,
    interpolation: { escapeValue: false },
});

export function currentLocale(): Locale {
    return localeStore.getStore() ?? DEFAULT_LOCALE;
}

export function runWithLocale<T>(locale: Locale, fn: () => T): T {
    return localeStore.run(locale, fn);
}

export function translatorFor(locale: Locale): Translate {
    return i18n.getFixedT(locale) as unknown as Translate;
}

export const t: Translate = (key, values) => translatorFor(currentLocale())(key, values);
