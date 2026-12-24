import { FlaskConical } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Badge } from "@/components/ui/badge";

export function ExperimentalBadge() {
    const { t } = useTranslation();
    return (
        <Badge className="-my-1 bg-highlight text-highlight-foreground" title={t("experimental.hint")}>
            <FlaskConical />
            <span className="sr-only sm:not-sr-only">{t("experimental.label")}</span>
        </Badge>
    );
}
