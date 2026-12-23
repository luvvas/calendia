import { useTranslation } from "react-i18next";
import { CalendiaMark } from "@/components/brand/calendia-mark";

export function PageLoader() {
    const { t } = useTranslation();
    return (
        <div role="status" className="flex min-h-svh items-center justify-center">
            <CalendiaMark className="size-14 motion-safe:animate-pulse" />
            <span className="sr-only">{t("loading")}</span>
        </div>
    );
}
