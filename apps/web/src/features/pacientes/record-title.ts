import type { ParseKeys } from "i18next";
import { dateFormat } from "@/i18n/format";
import { i18n } from "@/i18n";

export const CATEGORY_LABEL_KEYS: Record<string, Extract<ParseKeys<"pacientes">, `categories.${string}`>> = {
    evolucao: "categories.progressNote",
    contrato: "categories.contract",
    atestado: "categories.certificate",
    laudo: "categories.report",
    documento_externo: "categories.externalDocument",
    teste_psicologico: "categories.psychologicalTest",
    outro: "categories.other",
};

export function suggestedTitle(category: string, date: Date | undefined): string {
    const labelKey = category === "outro" ? undefined : CATEGORY_LABEL_KEYS[category];
    const kind = labelKey ? i18n.t(`pacientes:${labelKey}`) : i18n.t("pacientes:recordForm.genericKind");
    return date
        ? i18n.t("pacientes:recordForm.autoTitle", { kind, date: dateFormat({ dateStyle: "short" }).format(date) })
        : kind;
}

export function editableTitle({ title, category, dateOfService }: { title: string; category: string; dateOfService: Date }): string {
    return title === suggestedTitle(category, dateOfService) ? "" : title;
}
