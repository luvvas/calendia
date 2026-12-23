import { i18n } from ".";
import { DEFAULT_LOCALE, matchLocale, type Locale } from "./config";

const INTL_LOCALES: Record<Locale, string> = {
    "pt-BR": "pt-BR",
    en: "en-GB",
    es: "es",
};

const formatters = new Map<string, Intl.DateTimeFormat>();

export function currentLocale(): Locale {
    return matchLocale(i18n.language) ?? DEFAULT_LOCALE;
}

export function localeHeader() {
    return { "Accept-Language": currentLocale() };
}

export function dateFormat(options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
    const locale = INTL_LOCALES[currentLocale()];
    const key = `${locale}:${JSON.stringify(options)}`;
    let formatter = formatters.get(key);
    if (!formatter) {
        formatter = new Intl.DateTimeFormat(locale, options);
        formatters.set(key, formatter);
    }
    return formatter;
}

export function formatCompactCurrency(value: number) {
    const amount = new Intl.NumberFormat(INTL_LOCALES[currentLocale()], {
        notation: "compact",
        maximumFractionDigits: 1,
    }).format(value);
    return `R$\u00a0${amount}`;
}
