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

interface Screenshot {
    src: string;
    width: number;
    height: number;
}

interface FeatureSlide {
    icon: ElementType;
    title: string;
    address: string;
    subtitle: string;
    description: string;
    image: Screenshot;
}

const featureSlides: FeatureSlide[] = [
    {
        icon: Calendar,
        title: "Agendamento",
        address: "calendia.app.br/agendamento",
        subtitle: "Sua semana organizada em poucos cliques",
        description:
            "Crie a série semanal de uma vez, arraste a sessão para remarcar e veja os horários livres do dia. Se houver conflito, a Calendia avisa antes de salvar.",
        image: { src: agendamentoImg, width: 1920, height: 909 },
    },
    {
        icon: BellRing,
        title: "Lembrete por e-mail",
        address: "E-mail recebido pelo paciente",
        subtitle: "Menos faltas, sem você precisar lembrar",
        description:
            "O paciente recebe um e-mail antes da sessão, com data, horário e o link da teleconsulta. Você escolhe a antecedência.",
        image: { src: lembreteImg, width: 1920, height: 909 },
    },
    {
        icon: Video,
        title: "Consulta Online",
        address: "calendia.app.br/consulta",
        subtitle: "Videochamada pensada para a sessão",
        description:
            "O paciente entra por um link, sem instalar nada. Durante a sessão, use o chat, desenhe no quadro e compartilhe a tela. As mensagens do chat não ficam salvas.",
        image: { src: consultaImg, width: 1920, height: 909 },
    },
    {
        icon: Users,
        title: "Pacientes",
        address: "calendia.app.br/pacientes",
        subtitle: "Cadastro e histórico completos",
        description:
            "Gerencie todos os seus pacientes em um só lugar. Acesse informações de contato, histórico de atendimentos e linha do tempo clínica com rapidez.",
        image: { src: pacientesImg, width: 1920, height: 909 },
    },
    {
        icon: FileText,
        title: "Prontuário",
        address: "calendia.app.br/pacientes",
        subtitle: "Registros clínicos organizados por sessão",
        description:
            "Escreva prontuários com status de rascunho ou finalizado. Anexe PDFs, organize por data e mantenha o histórico clínico seguro e acessível.",
        image: { src: prontuarioImg, width: 1920, height: 909 },
    },
    {
        icon: HandCoins,
        title: "Cobranças",
        address: "calendia.app.br/financeiro",
        subtitle: "Saiba quem pagou e quem falta pagar",
        description:
            "A sessão concluída vira cobrança no valor combinado com o paciente. Registre o pagamento, abra a cobrança no WhatsApp com o Pix copia e cola e imprima o recibo.",
        image: { src: cobrancasImg, width: 1920, height: 909 },
    },
    {
        icon: BarChart3,
        title: "Financeiro",
        address: "calendia.app.br/financeiro",
        subtitle: "Receitas e despesas do consultório",
        description:
            "Acompanhe receitas e despesas, visualize gráficos de fluxo de caixa e importe lançamentos via CSV para manter suas finanças organizadas.",
        image: { src: financeiroImg, width: 1920, height: 909 },
    },
    {
        icon: Building2,
        title: "Clínicas",
        address: "calendia.app.br/clinicas",
        subtitle: "Salas compartilhadas sem choque de horário",
        description:
            "Cadastre as salas da clínica e convide as colegas. A mesma sala não é reservada duas vezes no mesmo horário, e ninguém vê os dados dos pacientes das outras.",
        image: { src: clinicasImg, width: 1920, height: 909 },
    },
    {
        icon: FolderOpen,
        title: "Documentos",
        address: "calendia.app.br/documentos",
        subtitle: "Biblioteca de modelos e arquivos PDF",
        description:
            "Armazene contratos, modelos de anamnese e outros documentos PDF. Visualize, baixe e edite metadados diretamente na plataforma.",
        image: { src: documentosImg, width: 1920, height: 909 },
    },
    {
        icon: House,
        title: "Início",
        address: "calendia.app.br/inicio",
        subtitle: "O dia do consultório em uma tela",
        description:
            "Ao entrar, você vê as próximas sessões, os pagamentos pendentes, os aniversariantes e os prontuários que ainda faltam finalizar.",
        image: { src: inicioImg, width: 1920, height: 909 },
    },
];

const extraFeatures: { icon: ElementType; title: string; description: string }[] = [
    {
        icon: CalendarSync,
        title: "Eventos do Google Agenda",
        description:
            "Conecte sua conta e revise os eventos antes de importar. A Calendia só lê a sua agenda do Google, nunca altera.",
    },
    {
        icon: FileSpreadsheet,
        title: "Financeiro no Excel",
        description: "Exporte as transações do mês em CSV, com os totais prontos para abrir no Excel ou no LibreOffice.",
    },
    {
        icon: Download,
        title: "Seus dados são seus",
        description: "Baixe tudo em um arquivo .zip quando quiser, com os PDFs de documentos e prontuários.",
    },
];

export function TabFuncionalidades() {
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
                <SectionHeading title="Veja o sistema em ação">
                    Navegue pelos módulos e conheça a interface da Calendia.
                </SectionHeading>

                <div className="flex justify-center gap-2 mb-8">
                    {featureSlides.map((_, i) => (
                        <button
                            key={i}
                            type="button"
                            aria-label={`Ir para slide ${i + 1}`}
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
                                return (
                                    <CarouselItem key={slide.title}>
                                        <div className="flex flex-col gap-6">
                                            <div className="rounded-xl bg-card overflow-hidden text-card-foreground">
                                                <div className="flex items-center gap-1.5 px-4 py-3 border-b bg-muted/50">
                                                    <span className="size-3 rounded-full bg-muted-foreground/20" />
                                                    <span className="size-3 rounded-full bg-muted-foreground/20" />
                                                    <span className="size-3 rounded-full bg-muted-foreground/20" />
                                                    <div className="ml-3 flex-1 rounded bg-muted h-5 max-w-xs text-[14px] text-muted-foreground/50 flex items-center px-2">
                                                        {slide.address}
                                                    </div>
                                                </div>

                                                <button
                                                    type="button"
                                                    aria-label={`Ampliar tela do módulo ${slide.title}`}
                                                    className="w-full cursor-zoom-in -outline-offset-4 [--ring:var(--primary)]"
                                                    onClick={() => setLightbox(slide)}
                                                >
                                                    <img
                                                        src={slide.image.src}
                                                        width={slide.image.width}
                                                        height={slide.image.height}
                                                        alt={`Tela do módulo ${slide.title}`}
                                                        loading={index === 0 ? "eager" : "lazy"}
                                                        decoding="async"
                                                        className="h-auto w-full object-cover object-top"
                                                    />
                                                </button>
                                            </div>

                                            <div className="text-center space-y-2 pb-2">
                                                <div className="inline-flex items-center gap-2 text-xs font-medium text-highlight-foreground bg-highlight rounded-full px-3 py-1">
                                                    <Icon className="size-3.5" />
                                                    {slide.title}
                                                </div>
                                                <h3 className="text-lg font-semibold tracking-tight">
                                                    {slide.subtitle}
                                                </h3>
                                                <p className="text-sm max-w-xl mx-auto leading-relaxed">
                                                    {slide.description}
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
                <SectionHeading title="E ainda tem mais" />
                <ul className="grid gap-6 sm:grid-cols-3">
                    {extraFeatures.map(({ icon: Icon, title, description }) => (
                        <li key={title} className="space-y-3 rounded-xl border bg-card p-6">
                            <div className="flex items-center gap-3">
                                <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                                    <Icon className="size-5" aria-hidden="true" />
                                </div>
                                <h3 className="font-semibold">{title}</h3>
                            </div>
                            <p className="text-sm leading-relaxed text-muted-foreground">{description}</p>
                        </li>
                    ))}
                </ul>
            </LandingSection>

            <Dialog open={lightbox !== null} onOpenChange={(open) => { if (!open) setLightbox(null); }}>
                <DialogContent aria-describedby={undefined} className="w-auto max-w-[calc(100%-2rem)] bg-transparent p-0 ring-0 sm:max-w-[min(90vw,1600px)]">
                    <DialogTitle className="sr-only">
                        {lightbox ? `Tela do módulo ${lightbox.title}` : "Tela ampliada"}
                    </DialogTitle>
                    {lightbox && (
                        <img
                            src={lightbox.image.src}
                            width={lightbox.image.width}
                            height={lightbox.image.height}
                            alt={`Tela do módulo ${lightbox.title} ampliada`}
                            decoding="async"
                            className="h-auto max-h-[90vh] w-auto max-w-full rounded-lg shadow-2xl"
                        />
                    )}
                </DialogContent>
            </Dialog>
        </>
    );
}
