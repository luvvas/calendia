export const LOCALES = ["pt-BR", "en", "es"] as const;

export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = "pt-BR";

export function toLocale(value: unknown): Locale {
    return LOCALES.find((locale) => locale === value) ?? DEFAULT_LOCALE;
}
