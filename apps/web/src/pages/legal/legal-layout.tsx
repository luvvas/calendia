import { CalendiaMark, CalendiaWordmark } from "@/components/brand/calendia-mark";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

export function Section({ title, children }: { title: string; children: ReactNode }) {
    return (
        <section className="space-y-3">
            <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
            <div className="text-sm text-muted-foreground leading-relaxed space-y-2">{children}</div>
        </section>
    );
}

export function TranslationNotice({ children }: { children: ReactNode }) {
    return (
        <p role="note" className="rounded-lg bg-highlight px-4 py-3 text-sm font-medium text-highlight-foreground">
            {children}
        </p>
    );
}

interface LegalLayoutProps {
    title: string;
    updatedAt: string;
    children: ReactNode;
}

export function LegalLayout({ title, updatedAt, children }: LegalLayoutProps) {
    const { t } = useTranslation("landing");
    return (
        <div className="min-h-screen bg-background text-foreground">
            <header className="border-b bg-background/95 backdrop-blur sticky top-0 z-10">
                <div className="mx-auto max-w-3xl px-6 py-4 flex items-center gap-3">
                    <Link to="/" className="flex items-center gap-2.5">
                        <CalendiaMark className="size-8" />
                        <CalendiaWordmark className="text-lg" />
                    </Link>
                    <span className="text-muted-foreground text-sm">/ {title}</span>
                </div>
            </header>

            <main className="mx-auto max-w-3xl px-6 py-12 space-y-10">
                <div className="space-y-2">
                    <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
                    <p className="text-sm text-muted-foreground">{t("legal.updatedAt", { date: updatedAt })}</p>
                </div>

                {children}
            </main>

            <footer className="border-t">
                <div className="mx-auto max-w-3xl px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-muted-foreground">
                    <Link to="/" className="hover:text-foreground transition-colors">
                        {t("legal.backToHome")}
                    </Link>
                    <div className="flex gap-4">
                        <Link to="/politica-de-privacidade" className="hover:text-foreground transition-colors">
                            {t("legal.privacyPolicy.title")}
                        </Link>
                        <Link to="/termos-de-uso" className="hover:text-foreground transition-colors">
                            {t("legal.termsOfUse.title")}
                        </Link>
                    </div>
                </div>
            </footer>
        </div>
    );
}
