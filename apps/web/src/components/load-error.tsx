import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";

export function LoadError({ onRetry }: { onRetry: () => void }) {
    const { t } = useTranslation();
    return (
        <div role="alert" className="flex flex-1 flex-col items-center justify-center gap-3 p-12 text-center">
            <p className="text-sm text-muted-foreground">{t("loadError.title")}</p>
            <Button variant="outline" size="sm" onClick={onRetry}>
                {t("loadError.retry")}
            </Button>
        </div>
    );
}
