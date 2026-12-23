export const LOCALES = ["pt-BR", "en", "es"] as const;

export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = "pt-BR";

export function matchLocale(value: string | null | undefined): Locale | null {
    const language = value?.trim().toLowerCase().split(/[-_]/)[0];
    if (!language) return null;
    return LOCALES.find((locale) => locale.toLowerCase().split("-")[0] === language) ?? null;
}
