import lucasPhoto from "@/assets/photos/lucas-machado.webp";
import { CalendiaMark, CalendiaWordmark } from "@/components/brand/calendia-mark";
import {
    GraduationCap,
    Hammer,
    MessageCircle,
    MessagesSquare,
    Users,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Trans, useTranslation } from "react-i18next";
import {
    Armchair,
    BooksAndTea,
    DeskCalendar,
    FloorLamp,
    HangingPlant,
    PendantLamp,
    PictureFrames,
    PottedPlant,
    SideTable,
    WallClock,
} from "@/components/brand/office-objects";
import { LandingSection } from "./landing-section";

const DEVELOPER_NAME = "Lucas Machado";

const cycle = [
    {
        id: "conversations",
        icon: MessagesSquare,
    },
    {
        id: "priorities",
        icon: Users,
    },
    {
        id: "building",
        icon: Hammer,
    },
    {
        id: "feedback",
        icon: MessageCircle,
    },
] as const satisfies { id: string; icon: LucideIcon }[];

function SectionTitle({ title, subtitle }: { title: string; subtitle?: string }) {
    return (
        <div className="space-y-2">
            <h2 className="text-2xl font-bold tracking-tight">{title}</h2>
            {subtitle && <p className="leading-relaxed">{subtitle}</p>}
        </div>
    );
}

export function TabSobre() {
    const { t } = useTranslation("landing");
    return (
        <>
            <LandingSection
                tone="linen"
                left={<PictureFrames className="mt-24 mr-3 h-44" />}
                right={<HangingPlant className="ml-5 h-60" />}
                shelf={
                    <>
                        <PottedPlant className="h-32 sm:h-48" />
                        <SideTable className="hidden h-40 md:block" />
                        <div className="flex items-end gap-1 sm:gap-3">
                            <Armchair className="h-24 sm:h-36" />
                            <FloorLamp className="h-36 sm:h-56" />
                        </div>
                    </>
                }
            >
                <div className="grid items-center gap-10 md:grid-cols-[minmax(0,1fr)_auto]">
                    <div className="space-y-4">
                        <h2 className="text-3xl font-bold tracking-tight">
                            <Trans
                                t={t}
                                i18nKey="about.title"
                                components={{ highlight: <span className="text-primary" /> }}
                            />
                        </h2>
                        <p className="text-muted-foreground leading-relaxed">
                            <Trans
                                t={t}
                                i18nKey="about.intro"
                                components={{ strong: <strong className="text-foreground" /> }}
                            />
                        </p>
                        <p className="text-muted-foreground leading-relaxed">
                            {t("about.origin")}
                        </p>
                    </div>
                    <div className="mx-auto flex flex-col items-center gap-3 rounded-2xl border bg-card px-10 py-8 text-center">
                        <CalendiaMark className="size-28" />
                        <CalendiaWordmark className="text-3xl" />
                        <p className="text-sm font-medium text-brand-leaf">{t("about.nameOrigin")}</p>
                        <p className="max-w-56 text-sm text-muted-foreground leading-relaxed">
                            {t("about.nameMeaning")}
                        </p>
                    </div>
                </div>
            </LandingSection>

            <LandingSection
                tone="coral"
                className="space-y-6"
                left={<PendantLamp className="mr-6 h-48" />}
                right={<WallClock className="mt-24 ml-8 h-24" />}
                shelf={
                    <>
                        <BooksAndTea className="h-24 sm:h-32" />
                        <DeskCalendar className="h-20 sm:h-28" />
                    </>
                }
            >
                <SectionTitle title={t("about.team.title")} />
                <div className="flex flex-col items-center gap-6 rounded-2xl bg-card p-6 text-center text-card-foreground sm:flex-row sm:items-center sm:p-8 sm:text-left">
                    <img
                        src={lucasPhoto}
                        alt={t("about.team.photo", { name: DEVELOPER_NAME })}
                        width={112}
                        height={112}
                        loading="lazy"
                        className="size-28 shrink-0 rounded-full object-cover ring-4 ring-brand-petal/20"
                    />
                    <div className="space-y-3">
                        <div className="space-y-1">
                            <p className="text-lg font-semibold">{DEVELOPER_NAME}</p>
                            <p className="text-sm text-muted-foreground">{t("about.team.role")}</p>
                        </div>
                        <ul className="space-y-2 text-left">
                            <li className="flex gap-3 text-sm">
                                <GraduationCap className="mt-0.5 size-4 shrink-0 text-brand-leaf" aria-hidden="true" />
                                <span className="text-muted-foreground">
                                    {t("about.team.degree")}
                                </span>
                            </li>
                            <li className="flex gap-3 text-sm">
                                <GraduationCap className="mt-0.5 size-4 shrink-0 text-brand-leaf" aria-hidden="true" />
                                <span className="text-muted-foreground">
                                    {t("about.team.postgraduate")}
                                </span>
                            </li>
                        </ul>
                    </div>
                </div>
            </LandingSection>

            <LandingSection
                tone="linen"
                className="space-y-8"
                left={<HangingPlant className="mr-5 h-60" />}
                right={<PictureFrames className="mt-24 ml-3 h-44" />}
                shelf={
                    <>
                        <div className="flex items-end gap-1 sm:gap-3">
                            <FloorLamp className="h-36 sm:h-56" />
                            <Armchair className="h-24 sm:h-36" />
                        </div>
                        <SideTable className="h-28 sm:h-40" />
                    </>
                }
            >
                <SectionTitle
                    title={t("about.cycle.title")}
                    subtitle={t("about.cycle.subtitle")}
                />
                <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {cycle.map(({ id, icon: Icon }, index) => (
                        <li key={id} className="relative rounded-xl border bg-card p-5 space-y-3">
                            <div className="flex items-center gap-3">
                                <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">
                                    {index + 1}
                                </span>
                                <Icon className="size-5 text-brand-leaf" aria-hidden="true" />
                            </div>
                            <h3 className="font-semibold">{t(`about.cycle.items.${id}.title`)}</h3>
                            <p className="text-sm text-muted-foreground leading-relaxed">
                                {t(`about.cycle.items.${id}.description`)}
                            </p>
                        </li>
                    ))}
                </ol>
            </LandingSection>
        </>
    );
}
