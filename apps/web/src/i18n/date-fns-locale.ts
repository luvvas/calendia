import { enGB, es, ptBR, type Locale as DateFnsLocale } from "date-fns/locale";
import type { Locale } from "./config";
import { currentLocale } from "./format";

const DATE_FNS_LOCALES: Record<Locale, DateFnsLocale> = { "pt-BR": ptBR, en: enGB, es };

export function dateFnsLocale(): DateFnsLocale {
    return DATE_FNS_LOCALES[currentLocale()];
}
