import { DEFAULT_LOCALE, matchLocale, type Locale } from "./config";

const STORAGE_KEY = "psy:locale:v1";
const PATIENT_PATH = /^\/(consulta\/entrar|formulario)(\/|$)/;

interface LocaleSources {
    pathname: string;
    stored?: string | null;
    browser?: readonly string[];
}

export function resolveLocale({ pathname, stored, browser = [] }: LocaleSources): Locale {
    if (PATIENT_PATH.test(pathname)) return DEFAULT_LOCALE;
    for (const candidate of [stored, ...browser]) {
        const locale = matchLocale(candidate);
        if (locale) return locale;
    }
    return DEFAULT_LOCALE;
}

function loadStoredLocale(): string | null {
    try {
        return localStorage.getItem(STORAGE_KEY);
    } catch {
        return null;
    }
}

export function storeLocale(locale: Locale) {
    try {
        localStorage.setItem(STORAGE_KEY, locale);
    } catch {
        return;
    }
}

export function initialLocale(): Locale {
    return resolveLocale({
        pathname: window.location.pathname,
        stored: loadStoredLocale(),
    });
}
