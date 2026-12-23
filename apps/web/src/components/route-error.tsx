import { useTranslation } from "react-i18next";
import { useEffect } from "react";
import { isRouteErrorResponse, Link, useRouteError } from "react-router-dom";
import { TriangleAlert } from "lucide-react";
import { BrandScreen } from "@/components/brand/brand-screen";
import { Button } from "@/components/ui/button";
import { logger } from "@/lib/logger";

export function RouteError() {
    const { t } = useTranslation();
    const error = useRouteError();
    const isNotFound = isRouteErrorResponse(error) && error.status === 404;

    useEffect(() => {
        if (!isNotFound) logger.error("Erro ao renderizar a rota", error);
    }, [error, isNotFound]);

    return (
        <BrandScreen>
            <div className="flex size-16 items-center justify-center rounded-2xl bg-muted">
                <TriangleAlert className="size-8 text-muted-foreground" />
            </div>
            <div className="max-w-md space-y-1">
                <h1 className="text-lg font-semibold">
                    {isNotFound ? t("notFound.title") : t("errors.routeTitle")}
                </h1>
                <p className="text-sm text-muted-foreground">
                    {isNotFound
                        ? t("notFound.description")
                        : t("errors.routeDescription")}
                </p>
            </div>
            <div className="flex gap-2">
                <Button asChild variant="outline" size="sm">
                    <Link to="/inicio">{t("backToHome")}</Link>
                </Button>
                <Button size="sm" onClick={() => window.location.reload()}>
                    {t("reload")}
                </Button>
            </div>
        </BrandScreen>
    );
}
