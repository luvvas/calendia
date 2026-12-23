import { useTranslation } from "react-i18next";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { TransactionTypeFilter } from "../types";

const OPTIONS: TransactionTypeFilter[] = ["all", "income", "expense"];

function isTransactionTypeFilter(value: string): value is TransactionTypeFilter {
    return OPTIONS.some((option) => option === value);
}

interface TransactionTypeSelectProps {
    value: TransactionTypeFilter;
    onChange: (value: TransactionTypeFilter) => void;
}

export function TransactionTypeSelect({ value, onChange }: TransactionTypeSelectProps) {
    const { t } = useTranslation("financeiro");
    return (
        <Select
            value={value}
            onValueChange={(next) => {
                if (isTransactionTypeFilter(next)) onChange(next);
            }}
        >
            <SelectTrigger className="h-8 w-[130px] text-xs" aria-label={t("typeFilter.label")}>
                <SelectValue />
            </SelectTrigger>
            <SelectContent>
                {OPTIONS.map((option) => (
                    <SelectItem key={option} value={option} className="text-xs">
                        {t(`typeFilter.${option}`)}
                    </SelectItem>
                ))}
            </SelectContent>
        </Select>
    );
}
