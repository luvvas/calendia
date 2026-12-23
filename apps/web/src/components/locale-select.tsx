import { useTranslation } from "react-i18next";
import { LocaleFlag } from "@/components/brand/locale-flag";
import { Select, SelectContent, SelectItem, SelectTrigger } from "@/components/ui/select";
import { changeLocale } from "@/i18n/change-locale";
import { LOCALE_CODES, LOCALE_NAMES, LOCALES, type Locale } from "@/i18n/config";
import { currentLocale } from "@/i18n/format";
import { cn } from "@/lib/utils";

export function LocaleSelect({ id, className }: { id?: string; className?: string }) {
    const { t } = useTranslation();
    const active = currentLocale();

    return (
        <Select value={active} onValueChange={(value) => void changeLocale(value as Locale)}>
            <SelectTrigger
                id={id}
                size="sm"
                aria-label={`${t("language.label")}: ${LOCALE_NAMES[active]}`}
                className={cn("w-fit gap-1.5 border-transparent bg-transparent px-2 text-xs font-medium hover:bg-muted", className)}
            >
                <LocaleFlag locale={active} />
                <span>{LOCALE_CODES[active]}</span>
            </SelectTrigger>
            <SelectContent align="end" position="popper" className="min-w-0">
                {LOCALES.map((locale) => (
                    <SelectItem key={locale} value={locale} className="text-xs font-medium">
                        <LocaleFlag locale={locale} />
                        <span aria-hidden="true">{LOCALE_CODES[locale]}</span>
                        <span className="sr-only">{LOCALE_NAMES[locale]}</span>
                    </SelectItem>
                ))}
            </SelectContent>
        </Select>
    );
}
