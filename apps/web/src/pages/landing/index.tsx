import { useSession } from "@/lib/auth-client";
import { cn } from "@/lib/utils";
import { CalendiaMark, CalendiaWordmark } from "@/components/brand/calendia-mark";
import { useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { PageLoader } from "@/components/page-loader";
import { Button } from "@/components/ui/button";
import { TabFuncionalidades } from "./tab-funcionalidades";
import { TabInicio } from "./tab-inicio";
import { TabSobre } from "./tab-sobre";

type Tab = "inicio" | "funcionalidades" | "sobre";

const tabLabels: Record<Tab, string> = {
    inicio: "Início",
    funcionalidades: "Funcionalidades",
    sobre: "Sobre",
};

export function LandingGuard() {
    const { data: session, isPending } = useSession();

    if (isPending) return <PageLoader />;

    if (session) {
        return <Navigate to="/inicio" replace />;
    }

    return <LandingPage />;
}

export function LandingPage() {
    const [tab, setTab] = useState<Tab>("inicio");

    return (
        <div className="min-h-screen bg-background text-foreground">
            <header className="border-b bg-background/95 backdrop-blur sticky top-0 z-10">
                <div className="mx-auto max-w-5xl px-6 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-4 overflow-x-auto">
                        <div className="flex items-center gap-2.5 py-4 shrink-0">
                            <CalendiaMark className="size-9" />
                            <CalendiaWordmark className="text-xl" />
                        </div>

                        <nav className="flex items-center">
                            {(Object.keys(tabLabels) as Tab[]).map((t) => (
                                <button
                                    key={t}
                                    type="button"
                                    onClick={() => setTab(t)}
                                    className={cn(
                                        "px-3 py-4 text-sm whitespace-nowrap border-b-2 transition-colors",
                                        tab === t
                                            ? "border-primary font-medium text-foreground"
                                            : "border-transparent text-muted-foreground hover:text-foreground",
                                    )}
                                >
                                    {tabLabels[t]}
                                </button>
                            ))}
                        </nav>
                    </div>

                    <div className="flex items-center gap-3 py-4 shrink-0">
                        <Button asChild variant="ghost" size="sm">
                            <Link to="/login">Entrar</Link>
                        </Button>
                        <Button asChild size="sm">
                            <Link to="/login?tab=register">Tenho convite</Link>
                        </Button>
                    </div>
                </div>
            </header>

            {tab === "inicio" && <TabInicio />}
            {tab === "funcionalidades" && <TabFuncionalidades />}
            {tab === "sobre" && <TabSobre />}

            <footer className="bg-primary text-primary-foreground [--ring:var(--primary-foreground)] [&_:focus-visible]:outline-ring">
                <div className="mx-auto max-w-5xl px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
                    <div className="flex items-center gap-2">
                        <CalendiaMark className="size-6" />
                        <CalendiaWordmark className="text-sm text-primary-foreground" />
                    </div>
                    <div className="flex items-center gap-4">
                        <p>Gestão clínica para psicólogas brasileiras.</p>
                        <Link to="/politica-de-privacidade" className="underline-offset-4 hover:underline">
                            Privacidade
                        </Link>
                        <Link to="/termos-de-uso" className="underline-offset-4 hover:underline">
                            Termos
                        </Link>
                    </div>
                </div>
            </footer>
        </div>
    );
}
