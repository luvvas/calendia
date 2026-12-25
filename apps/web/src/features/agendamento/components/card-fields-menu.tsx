import { useTranslation } from "react-i18next";
import { SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
    DropdownMenu,
    DropdownMenuCheckboxItem,
    DropdownMenuContent,
    DropdownMenuLabel,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { CARD_FIELDS, type CardField, type HiddenCardFields } from "../lib/card-fields";

interface CardFieldsMenuProps {
    hidden: HiddenCardFields;
    onVisibleChange: (field: CardField, visible: boolean) => void;
}

export function CardFieldsMenu({ hidden, onVisibleChange }: CardFieldsMenuProps) {
    const { t } = useTranslation("agendamento");
    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="gap-1.5" title={t("cardFields.open")} id="btn-card-fields">
                    <SlidersHorizontal className="size-4" />
                    {t("cardFields.short")}
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-60">
                <DropdownMenuLabel>{t("cardFields.title")}</DropdownMenuLabel>
                {CARD_FIELDS.map((field) => (
                    <DropdownMenuCheckboxItem
                        key={field}
                        checked={!hidden.has(field)}
                        onCheckedChange={(visible) => onVisibleChange(field, visible)}
                        onSelect={(event) => event.preventDefault()}
                    >
                        {t(`cardFields.options.${field}`)}
                    </DropdownMenuCheckboxItem>
                ))}
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
