import { useTranslation } from "react-i18next";
import { Armchair, FloorLamp, PottedPlant, SideTable } from "@/components/brand/office-objects";
import { daySummary, greeting, isNight } from "../day-summary";
import type { HomeSession } from "../types";

interface WelcomeBannerProps {
    firstName?: string;
    now: Date;
    sessions?: HomeSession[];
}

export function WelcomeBanner({ firstName, now, sessions }: WelcomeBannerProps) {
    const { t } = useTranslation("inicio");
    return (
        <section
            aria-label={t("welcome.label")}
            className="flex items-end justify-between gap-4 overflow-hidden rounded-xl bg-primary px-5 text-primary-foreground [--decor-ground:var(--primary)] [--decor-mug:var(--card)] [--decor:var(--highlight)] sm:px-6"
        >
            <div className="min-w-0 self-center py-6">
                <h2 className="text-xl font-bold tracking-tight sm:text-2xl">
                    {greeting(now)}
                    {firstName ? `, ${firstName}` : ""}
                </h2>
                <p className="mt-1 min-h-5 text-sm">{sessions && daySummary(sessions, now)}</p>
            </div>
            <div aria-hidden="true" data-slot="illustration" className="shrink-0 pt-4 in-data-[no-illustrations]:hidden">
                <div className="flex items-end gap-3 lg:gap-5">
                    <FloorLamp light={isNight(now) ? "on" : "off"} className="hidden h-32 sm:block" />
                    <Armchair className="h-20 sm:h-24" />
                    <SideTable className="hidden h-28 lg:block" />
                    <PottedPlant className="hidden h-28 md:block" />
                </div>
            </div>
        </section>
    );
}
