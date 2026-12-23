import { Button } from "@/components/ui/button";
import { BETA_FORM_URL } from "@/lib/beta";
import {
    ArrowRight,
    BarChart3,
    BookOpen,
    Building2,
    Calendar,
    ChevronDown,
    ChevronUp,
    FileText,
    FolderOpen,
    Globe,
    KeyRound,
    Scale,
    Server,
    ShieldCheck,
    Users,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useState } from "react";
import { Trans, useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { HeroCarousel } from "./hero-carousel";
import { Meadow } from "@/components/brand/meadow";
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
import { LandingSection, SectionHeading } from "./landing-section";

const features = [
    {
        id: "appointments",
        icon: Calendar,
    },
    {
        id: "patients",
        icon: Users,
    },
    {
        id: "records",
        icon: FileText,
    },
    {
        id: "financial",
        icon: BarChart3,
    },
    {
        id: "documents",
        icon: FolderOpen,
    },
    {
        id: "clinics",
        icon: Building2,
    },
] as const;

const featureTones = [
    "bg-brand-petal/15 text-primary",
    "bg-brand-leaf/15 text-brand-leaf",
    "bg-brand-petal-light/25 text-brand-core dark:text-brand-petal-light",
];

const securityItems = [
    {
        id: "encryption",
        icon: KeyRound,
    },
    {
        id: "isolation",
        icon: ShieldCheck,
    },
    {
        id: "backup",
        icon: Server,
    },
    {
        id: "files",
        icon: FolderOpen,
    },
] as const;

const norms = [
    {
        id: "lgpd",
        icon: Scale,
    },
    {
        id: "marcoCivil",
        icon: Globe,
    },
    {
        id: "ethics",
        icon: BookOpen,
    },
    {
        id: "records",
        icon: FileText,
    },
] as const satisfies { id: string; icon: LucideIcon }[];

const faqItems = ["free", "install", "visibility", "clinic", "importFinances", "googleCalendar"] as const;

function FaqItem({ question, answer }: { question: string; answer: string }) {
    const [open, setOpen] = useState(false);
    return (
        <div className="overflow-hidden rounded-lg border bg-card">
            <button
                type="button"
                onClick={() => setOpen((v) => !v)}
                className="w-full flex items-center justify-between px-5 py-4 text-left text-sm font-medium hover:bg-muted/50 transition-colors"
            >
                {question}
                {open ? (
                    <ChevronUp className="size-4 shrink-0 text-muted-foreground" />
                ) : (
                    <ChevronDown className="size-4 shrink-0 text-muted-foreground" />
                )}
            </button>
            {open && (
                <div className="px-5 pb-4 text-sm text-muted-foreground leading-relaxed border-t bg-muted/20">
                    <p className="pt-3">{answer}</p>
                </div>
            )}
        </div>
    );
}

export function TabInicio() {
    const { t } = useTranslation("landing");
    return (
        <>
            <LandingSection
                tone="linen"
                className="pt-14 pb-20 lg:pt-16"
                left={<PictureFrames className="mt-24 mr-2 h-44" />}
                right={<HangingPlant className="ml-4 h-60" />}
                shelf={
                    <>
                        <div className="flex items-end gap-1 sm:gap-3">
                            <FloorLamp className="h-36 sm:h-56" />
                            <Armchair className="h-24 sm:h-36" />
                        </div>
                        <SideTable className="hidden h-40 md:block" />
                        <PottedPlant className="h-32 sm:h-48" />
                    </>
                }
            >
                <div className="grid items-center gap-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
                    <div className="text-center lg:text-left">
                        <p className="mb-5 inline-flex items-center gap-2 rounded-full bg-highlight px-3 py-1 text-xs font-medium text-highlight-foreground">
                            <span className="size-1.5 rounded-full bg-brand-petal" aria-hidden="true" />
                            {t("hero.badge")}
                        </p>
                        <h1 className="mb-5 text-4xl font-bold leading-tight tracking-tight sm:text-5xl">
                            <Trans
                                t={t}
                                i18nKey="hero.title"
                                components={{ highlight: <span className="text-primary" /> }}
                            />
                        </h1>
                        <p className="mb-8 text-lg leading-relaxed text-muted-foreground">
                            {t("hero.description")}
                        </p>
                        <div className="flex flex-col items-center justify-center gap-3 sm:flex-row lg:justify-start">
                            <Button asChild size="lg" className="gap-2">
                                <a href={BETA_FORM_URL} target="_blank" rel="noopener noreferrer">
                                    {t("hero.joinBeta")}
                                    <ArrowRight className="size-4" />
                                </a>
                            </Button>
                            <Button asChild size="lg" variant="outline">
                                <Link to="/login">{t("hero.haveAccount")}</Link>
                            </Button>
                        </div>
                    </div>

                    <div className="relative mx-auto w-full max-w-md">
                        <Meadow className="block h-auto w-full" />
                        <HeroCarousel />
                    </div>
                </div>
            </LandingSection>

            <LandingSection
                tone="coral"
                left={<PendantLamp className="mr-6 h-48" />}
                right={<WallClock className="mt-28 ml-8 h-24" />}
                shelf={
                    <>
                        <BooksAndTea className="h-24 sm:h-32" />
                        <DeskCalendar className="h-20 sm:h-28" />
                    </>
                }
            >
                <SectionHeading title={t("modules.title")}>{t("modules.subtitle")}</SectionHeading>
                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                    {features.map(({ id, icon: Icon }, index) => (
                        <div
                            key={id}
                            className="space-y-3 rounded-xl bg-card p-6 text-card-foreground"
                        >
                            <div className="flex items-center gap-3">
                                <div
                                    className={`flex size-10 shrink-0 items-center justify-center rounded-lg ${featureTones[index % featureTones.length]}`}
                                >
                                    <Icon className="size-5" />
                                </div>
                                <h3 className="font-semibold">{t(`modules.items.${id}.title`)}</h3>
                            </div>
                            <p className="text-sm text-muted-foreground leading-relaxed">
                                {t(`modules.items.${id}.description`)}
                            </p>
                        </div>
                    ))}
                </div>
            </LandingSection>

            <LandingSection
                tone="linen"
                left={<HangingPlant className="mr-5 h-60" />}
                right={<PictureFrames className="mt-32 ml-3 h-44" />}
                shelf={
                    <>
                        <PottedPlant className="h-32 sm:h-44" />
                        <div className="flex items-end gap-3">
                            <SideTable className="hidden h-36 sm:block" />
                            <Armchair className="h-24 sm:h-36" />
                        </div>
                    </>
                }
            >
                <SectionHeading title={t("security.title")}>
                    {t("security.subtitle")}
                </SectionHeading>
                <div className="grid gap-6 sm:grid-cols-2">
                    {securityItems.map(({ id, icon: Icon }) => (
                        <div key={id} className="flex gap-4 rounded-xl border bg-card p-6">
                            <div className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary shrink-0">
                                <Icon className="size-5" />
                            </div>
                            <div className="space-y-1">
                                <h3 className="font-semibold text-sm">{t(`security.items.${id}.title`)}</h3>
                                <p className="text-sm text-muted-foreground leading-relaxed">
                                    {t(`security.items.${id}.description`)}
                                </p>
                            </div>
                        </div>
                    ))}
                </div>
            </LandingSection>

            <LandingSection
                tone="coral"
                left={<WallClock className="mt-24 mr-8 h-24" />}
                right={<PendantLamp className="ml-6 h-48" />}
                shelf={
                    <>
                        <DeskCalendar className="h-20 sm:h-28" />
                        <BooksAndTea className="h-24 sm:h-32" />
                    </>
                }
            >
                <SectionHeading title={t("norms.title")} />
                <div className="space-y-6">
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                        {norms.map(({ id, icon: Icon }) => (
                            <div key={id} className="space-y-2 rounded-xl bg-card p-5 text-card-foreground">
                                <div className="flex items-center gap-3">
                                    <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-accent text-accent-foreground">
                                        <Icon className="size-4" aria-hidden="true" />
                                    </div>
                                    <h3 className="text-sm font-semibold">{t(`norms.items.${id}.title`)}</h3>
                                </div>
                                <p className="text-sm text-muted-foreground leading-relaxed">
                                    {t(`norms.items.${id}.description`)}
                                </p>
                            </div>
                        ))}
                    </div>
                    <p className="text-center text-sm">
                        <Trans
                            t={t}
                            i18nKey="norms.footnote"
                            components={{
                                privacy: (
                                    <Link
                                        to="/politica-de-privacidade"
                                        className="font-medium underline underline-offset-4"
                                    />
                                ),
                                terms: <Link to="/termos-de-uso" className="font-medium underline underline-offset-4" />,
                            }}
                        />
                    </p>
                </div>
            </LandingSection>

            <LandingSection
                tone="linen"
                left={<PictureFrames className="mt-28 mr-3 h-44" />}
                right={<HangingPlant className="ml-5 h-60" />}
                shelf={
                    <>
                        <div className="flex items-end gap-1 sm:gap-3">
                            <Armchair className="h-24 sm:h-36" />
                            <FloorLamp className="h-36 sm:h-56" />
                        </div>
                        <SideTable className="h-28 sm:h-40" />
                    </>
                }
            >
                <SectionHeading title={t("faq.title")}>{t("faq.subtitle")}</SectionHeading>
                <div className="space-y-3">
                    {faqItems.map((id) => (
                        <FaqItem
                            key={id}
                            question={t(`faq.items.${id}.question`)}
                            answer={t(`faq.items.${id}.answer`)}
                        />
                    ))}
                </div>
            </LandingSection>
        </>
    );
}
