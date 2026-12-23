import { applyLocale } from ".";
import type { Locale } from "./config";
import { storeLocale } from "./locale";

export function changeLocale(locale: Locale) {
    storeLocale(locale);
    return applyLocale(locale);
}
