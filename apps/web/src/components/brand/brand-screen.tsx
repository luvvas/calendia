import type { ReactNode } from "react";
import { CalendiaMark, CalendiaWordmark } from "./calendia-mark";
import { ScreenScenery } from "./screen-scenery";

export function BrandScreen({ children, scenery = false }: { children: ReactNode; scenery?: boolean }) {
    return (
        <div className="flex min-h-svh flex-col bg-background px-6 py-6 sm:px-10">
            <header className="flex items-center gap-2.5">
                <CalendiaMark className="size-9" />
                <CalendiaWordmark className="text-xl" />
            </header>
            <main className="flex flex-1 flex-col items-center justify-center gap-6 py-10 text-center">{children}</main>
            {scenery && <ScreenScenery />}
        </div>
    );
}
