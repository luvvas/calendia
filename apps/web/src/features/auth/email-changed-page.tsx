import { Button } from "@/components/ui/button";
import { trpc } from "@/lib/trpc";
import { useSession } from "@/lib/auth-client";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Link, useSearchParams } from "react-router-dom";
import { AuthShell } from "./components/auth-shell";

const ERROR_KEYS = {
    TOKEN_EXPIRED: "emailChanged.expired",
    INVALID_TOKEN: "emailChanged.invalid",
    USER_NOT_FOUND: "emailChanged.userNotFound",
    INVALID_USER: "emailChanged.otherAccount",
} as const;

export function EmailChangedPage() {
    const { t } = useTranslation("auth");
    const [searchParams] = useSearchParams();
    const errorCode = searchParams.get("error");
    const { data: session } = useSession();
    const utils = trpc.useUtils();

    useEffect(() => {
        if (!errorCode) void utils.psychologist.me.invalidate();
    }, [errorCode, utils]);

    const destination = session ? "/inicio" : "/login";
    const label = session ? t("emailChanged.goHome") : t("goToLogin");

    if (errorCode) {
        const errorKey = errorCode in ERROR_KEYS ? ERROR_KEYS[errorCode as keyof typeof ERROR_KEYS] : "emailChanged.failed";
        return (
            <AuthShell
                title={t("emailChanged.failedTitle")}
                description={t(errorKey)}
            >
                <Button asChild variant="outline" className="w-full">
                    <Link to={destination}>{label}</Link>
                </Button>
            </AuthShell>
        );
    }

    return (
        <AuthShell
            title={t("emailChanged.title")}
            description={
                session
                    ? t("emailChanged.descriptionWithEmail", { email: session.user.email })
                    : t("emailChanged.description")
            }
        >
            <Button asChild className="w-full">
                <Link to={destination}>{label}</Link>
            </Button>
        </AuthShell>
    );
}
