import {
    Carousel,
    CarouselContent,
    CarouselItem,
    CarouselNext,
    CarouselPrevious,
    type CarouselApi,
} from "@/components/ui/carousel";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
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
import agendamentoImg from "@/assets/screenshots/agendamento.webp";
import clinicasImg from "@/assets/screenshots/clinicas.webp";
import cobrancasImg from "@/assets/screenshots/cobrancas.webp";
import consultaImg from "@/assets/screenshots/consulta.webp";
import documentosImg from "@/assets/screenshots/documentos.webp";
import financeiroImg from "@/assets/screenshots/financeiro.webp";
import inicioImg from "@/assets/screenshots/inicio.webp";
import lembreteImg from "@/assets/screenshots/lembrete.webp";
import pacientesImg from "@/assets/screenshots/pacientes.webp";
import prontuarioImg from "@/assets/screenshots/prontuario.webp";
import {
    BarChart3,
    BellRing,
    Building2,
    Calendar,
    CalendarSync,
    Download,
    FileSpreadsheet,
    FileText,
    FolderOpen,
    HandCoins,
    House,
    Users,
    Video,
} from "lucide-react";
import { type ElementType, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import type { Resources } from "@/i18n/types";

interface Screenshot {
    src: string;
    width: number;
    height: number;
}

interface FeatureSlide {
    id: keyof Resources["landing"]["tour"]["slides"];
    icon: ElementType;
    address?: string;
    image: Screenshot;
}

const featureSlides: FeatureSlide[] = [
    {
        id: "appointments",
        icon: Calendar,
        address: "calendia.app.br/agendamento",
        image: { src: agendamentoImg, width: 1920, height: 909 },
    },
    {
        id: "reminder",
        icon: BellRing,
        image: { src: lembreteImg, width: 1920, height: 909 },
    },
    {
        id: "onlineSession",
        icon: Video,
        address: "calendia.app.br/consulta",
        image: { src: consultaImg, width: 1920, height: 909 },
    },
    {
        id: "patients",
        icon: Users,
        address: "calendia.app.br/pacientes",
        image: { src: pacientesImg, width: 1920, height: 909 },
    },
    {
        id: "records",
        icon: FileText,
        address: "calendia.app.br/pacientes",
        image: { src: prontuarioImg, width: 1920, height: 909 },
    },
    {
        id: "charges",
        icon: HandCoins,
        address: "calendia.app.br/financeiro",
        image: { src: cobrancasImg, width: 1920, height: 909 },
    },
    {
        id: "financial",
        icon: BarChart3,
        address: "calendia.app.br/financeiro",
        image: { src: financeiroImg, width: 1920, height: 909 },
    },
    {
        id: "clinics",
        icon: Building2,
        address: "calendia.app.br/clinicas",
        image: { src: clinicasImg, width: 1920, height: 909 },
    },
    {
        id: "documents",
        icon: FolderOpen,
        address: "calendia.app.br/documentos",
        image: { src: documentosImg, width: 1920, height: 909 },
    },
    {
        id: "home",
        icon: House,
        address: "calendia.app.br/inicio",
        image: { src: inicioImg, width: 1920, height: 909 },
    },
];

const extraFeatures = [
    {
        id: "googleCalendar",
        icon: CalendarSync,
    },
    {
        id: "spreadsheet",
        icon: FileSpreadsheet,
    },
    {
        id: "ownership",
        icon: Download,
    },
] as const satisfies { id: string; icon: ElementType }[];

export function TabFuncionalidades() {
    const { t } = useTranslation("landing");
    const [api, setApi] = useState<CarouselApi>();
    const [current, setCurrent] = useState(0);
    const [lightbox, setLightbox] = useState<FeatureSlide | null>(null);

    useEffect(() => {
        if (!api) return;
        const onSelect = () => setCurrent(api.selectedScrollSnap());
        api.on("select", onSelect).on("reInit", onSelect);
        return () => {
            api.off("select", onSelect).off("reInit", onSelect);
        };
    }, [api]);

    return (
        <>
            <LandingSection
                tone="coral"
                left={<PendantLamp className="mr-6 h-48" />}
                right={<WallClock className="mt-24 ml-8 h-24" />}
                shelf={
                    <>
                        <BooksAndTea className="h-24 sm:h-32" />
                        <DeskCalendar className="h-20 sm:h-28" />
                    </>
                }
            >
                <SectionHeading title={t("tour.title")}>
                    {t("tour.subtitle")}
                </SectionHeading>

                <div className="flex justify-center gap-2 mb-8">
                    {featureSlides.map((_, i) => (
                        <button
                            key={i}
                            type="button"
                            aria-label={t("tour.goToSlide", { number: i + 1 })}
                            onClick={() => api?.scrollTo(i)}
                            className={cn(
                                "rounded-full transition-all",
                                i === current
                                    ? "w-6 h-2 bg-primary-foreground"
                                    : "size-2 bg-primary-foreground/45 hover:bg-primary-foreground/75",
                            )}
                        />
                    ))}
                </div>

                <div className="relative">
                    <Carousel
                        setApi={setApi}
                        opts={{ loop: false, align: "start" }}
                        className="w-full"
                    >
                        <CarouselContent>
                            {featureSlides.map((slide, index) => {
                                const Icon = slide.icon;
                                const title = t(`tour.slides.${slide.id}.title`);
                                return (
                                    <CarouselItem key={slide.id}>
                                        <div className="flex flex-col gap-6">
                                            <div className="rounded-xl bg-card overflow-hidden text-card-foreground">
                                                <div className="flex items-center gap-1.5 px-4 py-3 border-b bg-muted/50">
                                                    <span className="size-3 rounded-full bg-muted-foreground/20" />
                                                    <span className="size-3 rounded-full bg-muted-foreground/20" />
                                                    <span className="size-3 rounded-full bg-muted-foreground/20" />
                                                    <div className="ml-3 flex-1 rounded bg-muted h-5 max-w-xs text-[14px] text-muted-foreground/50 flex items-center px-2">
                                                        {slide.address ?? t("tour.reminderAddress")}
                                                    </div>
                                                </div>

                                                <button
                                                    type="button"
                                                    aria-label={t("tour.enlarge", { module: title })}
                                                    className="w-full cursor-zoom-in -outline-offset-4 [--ring:var(--primary)]"
                                                    onClick={() => setLightbox(slide)}
                                                >
                                                    <img
                                                        src={slide.image.src}
                                                        width={slide.image.width}
                                                        height={slide.image.height}
                                                        alt={t("tour.screenshot", { module: title })}
                                                        loading={index === 0 ? "eager" : "lazy"}
                                                        decoding="async"
                                                        className="h-auto w-full object-cover object-top"
                                                    />
                                                </button>
                                            </div>

                                            <div className="text-center space-y-2 pb-2">
                                                <div className="inline-flex items-center gap-2 text-xs font-medium text-highlight-foreground bg-highlight rounded-full px-3 py-1">
                                                    <Icon className="size-3.5" />
                                                    {title}
                                                </div>
                                                <h3 className="text-lg font-semibold tracking-tight">
                                                    {t(`tour.slides.${slide.id}.subtitle`)}
                                                </h3>
                                                <p className="text-sm max-w-xl mx-auto leading-relaxed">
                                                    {t(`tour.slides.${slide.id}.description`)}
                                                </p>
                                            </div>
                                        </div>
                                    </CarouselItem>
                                );
                            })}
                        </CarouselContent>
                        <CarouselPrevious className="border-transparent text-foreground focus-visible:ring-ring focus-visible:ring-offset-3 focus-visible:ring-offset-primary max-[1079px]:hidden" />
                        <CarouselNext className="border-transparent text-foreground focus-visible:ring-ring focus-visible:ring-offset-3 focus-visible:ring-offset-primary max-[1079px]:hidden" />
                    </Carousel>
                </div>

            </LandingSection>

            <LandingSection
                tone="linen"
                left={<HangingPlant className="mr-5 h-60" />}
                right={<PictureFrames className="mt-20 ml-3 h-44" />}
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
                <SectionHeading title={t("extras.title")} />
                <ul className="grid gap-6 sm:grid-cols-3">
                    {extraFeatures.map(({ id, icon: Icon }) => (
                        <li key={id} className="space-y-3 rounded-xl border bg-card p-6">
                            <div className="flex items-center gap-3">
                                <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                                    <Icon className="size-5" aria-hidden="true" />
                                </div>
                                <h3 className="font-semibold">{t(`extras.items.${id}.title`)}</h3>
                            </div>
                            <p className="text-sm leading-relaxed text-muted-foreground">
                                {t(`extras.items.${id}.description`)}
                            </p>
                        </li>
                    ))}
                </ul>
            </LandingSection>

            <Dialog open={lightbox !== null} onOpenChange={(open) => { if (!open) setLightbox(null); }}>
                <DialogContent aria-describedby={undefined} className="w-auto max-w-[calc(100%-2rem)] bg-transparent p-0 ring-0 sm:max-w-[min(90vw,1600px)]">
                    <DialogTitle className="sr-only">
                        {lightbox
                            ? t("tour.screenshot", { module: t(`tour.slides.${lightbox.id}.title`) })
                            : t("tour.enlarged")}
                    </DialogTitle>
                    {lightbox && (
                        <img
                            src={lightbox.image.src}
                            width={lightbox.image.width}
                            height={lightbox.image.height}
                            alt={t("tour.enlargedScreenshot", { module: t(`tour.slides.${lightbox.id}.title`) })}
                            decoding="async"
                            className="h-auto max-h-[90vh] w-auto max-w-full rounded-lg shadow-2xl"
                        />
                    )}
                </DialogContent>
            </Dialog>
        </>
    );
}
