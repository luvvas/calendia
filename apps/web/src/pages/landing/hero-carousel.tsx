import { useEffect, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { CalendarDays, Clock, Lock, Video, Wallet } from "lucide-react";
import { cn } from "@/lib/utils";
import { stepSlide } from "./carousel";

const INTERVAL_MS = 4500;

type Slide = {
    id: "schedule" | "record" | "finance" | "call";
    icon: typeof Lock;
    body: ReactNode;
};

function AgendaSlide() {
    const { t } = useTranslation("landing");
    const sessions = [
        { time: "09:00", name: "Ana Beatriz", kind: t("hero.schedule.individual"), tone: "bg-brand-petal" },
        { time: "10:30", name: "Rafael e Júlia", kind: t("hero.schedule.couple"), tone: "bg-brand-leaf" },
        { time: "14:00", name: "Marina Lopes", kind: t("hero.schedule.assessment"), tone: "bg-brand-petal-light" },
    ];
    return (
        <>
            <SlideHeader
                title={t("hero.schedule.title")}
                subtitle={t("hero.schedule.date")}
                action={t("hero.schedule.action")}
            />
            <ul className="divide-y">
                {sessions.map((session) => (
                    <li key={session.time} className="flex items-center gap-3 py-3">
                        <span className={cn("h-9 w-1 rounded-full", session.tone)} />
                        <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-medium">{session.name}</p>
                            <p className="truncate text-xs text-muted-foreground">{session.kind}</p>
                        </div>
                        <span className="flex items-center gap-1 text-xs font-medium text-muted-foreground">
                            <Clock className="size-3.5" />
                            {session.time}
                        </span>
                    </li>
                ))}
            </ul>
        </>
    );
}

function RecordSlide() {
    const { t } = useTranslation("landing");
    return (
        <>
            <SlideHeader
                title={t("hero.record.title")}
                subtitle={t("hero.record.subtitle")}
                action={t("hero.record.action")}
            />
            <div className="space-y-3 py-1">
                <div className="space-y-1.5">
                    <p className="text-xs font-medium text-muted-foreground">{t("hero.record.complaint")}</p>
                    <div className="h-2 w-11/12 rounded-full bg-muted" />
                    <div className="h-2 w-8/12 rounded-full bg-muted" />
                </div>
                <div className="space-y-1.5">
                    <p className="text-xs font-medium text-muted-foreground">{t("hero.record.progress")}</p>
                    <div className="h-2 w-full rounded-full bg-muted" />
                    <div className="h-2 w-10/12 rounded-full bg-muted" />
                    <div className="h-2 w-6/12 rounded-full bg-muted" />
                </div>
                <div className="flex gap-2 pt-1">
                    <span className="rounded-full bg-brand-leaf/15 px-2.5 py-1 text-[11px] font-medium text-leaf-ink">
                        {t("hero.record.anxiety")}
                    </span>
                    <span className="rounded-full bg-brand-petal/15 px-2.5 py-1 text-[11px] font-medium text-primary">
                        {t("hero.record.sleep")}
                    </span>
                </div>
            </div>
        </>
    );
}

function FinanceSlide() {
    const { t } = useTranslation("landing");
    const bars = [38, 52, 46, 64, 58, 80];
    const months = ["jul", "aug", "sep", "oct", "nov", "dec"] as const;
    return (
        <>
            <SlideHeader
                title={t("hero.finance.title")}
                subtitle={t("hero.finance.month")}
                action={t("hero.finance.action")}
            />
            <p className="pt-1 text-2xl font-bold tracking-tight">R$ 8.420,00</p>
            <p className="text-xs font-medium text-leaf-ink">{t("hero.finance.comparison")}</p>
            <div className="mt-4 flex h-24 items-end gap-2.5">
                {bars.map((height, index) => (
                    <div key={months[index]} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
                        <div
                            className={cn("w-full rounded-md", index === bars.length - 1 ? "bg-primary" : "bg-brand-petal-light/60")}
                            style={{ height: `${height}%` }}
                        />
                        <span className="text-[10px] text-muted-foreground">{t(`hero.finance.months.${months[index]}`)}</span>
                    </div>
                ))}
            </div>
        </>
    );
}

function CallSlide() {
    const { t } = useTranslation("landing");
    return (
        <>
            <SlideHeader title={t("hero.call.title")} subtitle="Marina Lopes · 14:00" action={t("hero.call.action")} />
            <div className="relative mt-1 h-44 overflow-hidden rounded-xl bg-accent">
                <div className="absolute inset-0 flex items-center justify-center">
                    <div className="flex size-16 items-center justify-center rounded-full bg-white/70 text-xl font-semibold text-accent-foreground">
                        {"ML"}
                    </div>
                </div>
                <div className="absolute right-3 bottom-3 flex h-14 w-20 items-center justify-center rounded-lg bg-white/60 text-xs font-medium text-accent-foreground">
                    {t("hero.call.you")}
                </div>
                <span className="absolute top-3 left-3 rounded-full bg-black/30 px-2 py-0.5 text-[10px] font-medium text-white">
                    32:14
                </span>
            </div>
        </>
    );
}

const SLIDES: Slide[] = [
    {
        id: "schedule",
        icon: CalendarDays,
        body: <AgendaSlide />,
    },
    {
        id: "record",
        icon: Lock,
        body: <RecordSlide />,
    },
    {
        id: "finance",
        icon: Wallet,
        body: <FinanceSlide />,
    },
    {
        id: "call",
        icon: Video,
        body: <CallSlide />,
    },
];

function SlideHeader({ title, subtitle, action }: { title: string; subtitle: string; action: string }) {
    return (
        <div className="mb-3 flex items-center justify-between">
            <div>
                <p className="text-sm font-semibold">{title}</p>
                <p className="text-xs text-muted-foreground">{subtitle}</p>
            </div>
            <span className="rounded-md bg-primary px-2.5 py-1 text-xs font-medium text-primary-foreground">{action}</span>
        </div>
    );
}

function usePrefersReducedMotion() {
    const [reduced, setReduced] = useState(
        () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    );
    useEffect(() => {
        const query = window.matchMedia("(prefers-reduced-motion: reduce)");
        const onChange = () => setReduced(query.matches);
        query.addEventListener("change", onChange);
        return () => query.removeEventListener("change", onChange);
    }, []);
    return reduced;
}

export function HeroCarousel() {
    const { t } = useTranslation("landing");
    const [index, setIndex] = useState(0);
    const [paused, setPaused] = useState(false);
    const reducedMotion = usePrefersReducedMotion();

    useEffect(() => {
        if (paused || reducedMotion) return;
        const timer = window.setTimeout(() => setIndex((current) => stepSlide(current, SLIDES.length, 1)), INTERVAL_MS);
        return () => window.clearTimeout(timer);
    }, [index, paused, reducedMotion]);

    const slide = SLIDES[index];
    const ChipIcon = slide.icon;

    return (
        <div
            className="relative mx-auto w-full max-w-md"
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
            aria-roledescription={t("hero.carousel.role")}
            aria-label={t("hero.carousel.label")}
        >
            <div className="relative h-72 rounded-2xl bg-card p-5 text-card-foreground shadow-[0_28px_60px_-24px_rgba(59,44,36,0.35)]">
                <div key={index} className="animate-in fade-in slide-in-from-right-4 duration-500">
                    {slide.body}
                </div>
            </div>

            <div
                key={`chip-${index}`}
                className="absolute -bottom-6 -left-6 flex items-center gap-3 rounded-xl bg-card px-4 py-3 text-card-foreground shadow-[0_16px_40px_-16px_rgba(59,44,36,0.35)] animate-in fade-in slide-in-from-bottom-2 duration-500"
            >
                <span className="flex size-8 items-center justify-center rounded-lg bg-brand-leaf/15 text-brand-leaf">
                    <ChipIcon className="size-4" />
                </span>
                <div>
                    <p className="text-xs font-semibold">{t(`hero.${slide.id}.chipTitle`)}</p>
                    <p className="text-[11px] text-muted-foreground">{t(`hero.${slide.id}.chipDetail`)}</p>
                </div>
            </div>

        </div>
    );
}
