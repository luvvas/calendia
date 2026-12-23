import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { CalendiaMark, CalendiaWordmark } from "@/components/brand/calendia-mark";
import { ScreenScenery } from "@/components/brand/screen-scenery";
import { LocaleSelect } from "@/components/locale-select";

export function AuthShell({
    title,
    description,
    children,
}: {
    title: ReactNode;
    description?: ReactNode;
    children: ReactNode;
}) {
    return (
        <div className="relative flex min-h-screen flex-col bg-background px-6 py-6 sm:px-10">
            <header className="flex items-center justify-between">
                <Link to="/" className="flex w-fit items-center gap-2.5">
                    <CalendiaMark className="size-9" />
                    <CalendiaWordmark className="text-xl" />
                </Link>
                <LocaleSelect />
            </header>

            <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-10">
                <div className="mb-8 space-y-2 text-center">
                    <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
                    {description && <p className="text-sm text-muted-foreground">{description}</p>}
                </div>
                {children}
            </main>
            <ScreenScenery />
        </div>
    );
}

export function AuthErrorBanner({ message }: { message: string | null }) {
    if (!message) return null;
    return (
        <div role="alert" className="bg-destructive/15 text-destructive text-sm p-3 rounded-md font-medium">
            {message}
        </div>
    );
}
