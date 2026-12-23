import { PageLoader } from "@/components/page-loader";
import type { Locale } from "@/i18n/config";
import { currentLocale } from "@/i18n/format";
import { lazy, Suspense, type ComponentType, type LazyExoticComponent } from "react";
import { useTranslation } from "react-i18next";
import { LegalLayout } from "./legal/legal-layout";

const CONTENT: Record<Locale, LazyExoticComponent<ComponentType>> = {
    "pt-BR": lazy(() => import("./legal/privacy-policy.pt-BR")),
    en: lazy(() => import("./legal/privacy-policy.en")),
    es: lazy(() => import("./legal/privacy-policy.es")),
};

export function PrivacyPolicyPage() {
    const { t } = useTranslation("landing");
    const Content = CONTENT[currentLocale()];

    return (
        <LegalLayout title={t("legal.privacyPolicy.title")} updatedAt={t("legal.privacyPolicy.date")}>
            <Suspense fallback={<PageLoader />}>
                <Content />
            </Suspense>
        </LegalLayout>
    );
}
