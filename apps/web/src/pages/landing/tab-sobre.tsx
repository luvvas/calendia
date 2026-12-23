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

const cycle: { icon: LucideIcon; title: string; description: string }[] = [
    {
        icon: MessagesSquare,
        title: "Conversas semanais",
        description:
            "Toda semana, uma conversa com psicólogas e psicólogos que ainda não usam a Calendia, para entender rotinas e dores diferentes.",
    },
    {
        icon: Users,
        title: "Prioridades no grupo do beta",
        description: "Quem participa do beta ajuda a decidir o que vem primeiro.",
    },
    {
        icon: Hammer,
        title: "Construção",
        description: "O que foi combinado é desenvolvido e colocado no ar, com aviso do que mudou.",
    },
    {
        icon: MessageCircle,
        title: "Uso e retorno",
        description: "O grupo usa no dia a dia e conta o que funciona e o que não. E o ciclo recomeça.",
    },
];

function SectionTitle({ title, subtitle }: { title: string; subtitle?: string }) {
    return (
        <div className="space-y-2">
            <h2 className="text-2xl font-bold tracking-tight">{title}</h2>
            {subtitle && <p className="leading-relaxed">{subtitle}</p>}
        </div>
    );
}

export function TabSobre() {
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
                            Sobre a <span className="text-primary">Calendia</span>
                        </h2>
                        <p className="text-muted-foreground leading-relaxed">
                            A <strong className="text-foreground">Calendia</strong> é um sistema de gestão para o
                            consultório de psicologia: agenda, pacientes, prontuário, financeiro, documentos, clínicas
                            e videochamada, tudo no navegador. Está em beta fechado e é gratuito nesta fase; depois, terá
                            um valor acessível, pensado para cobrir os custos, e não para dar lucro.
                        </p>
                        <p className="text-muted-foreground leading-relaxed">
                            Ela nasceu de dois fatores: a necessidade real de psicólogas e psicólogos brasileiros
                            terem uma ferramenta prática para a rotina do consultório, e a vontade de construir algo
                            com impacto na comunidade, resolvendo um problema genuíno em vez de um projeto de
                            portfólio. Hoje, agenda no celular, prontuário no caderno, financeiro na planilha e
                            conversa no WhatsApp ficam cada um em um lugar diferente. A proposta é juntar tudo isso.
                        </p>
                    </div>
                    <div className="mx-auto flex flex-col items-center gap-3 rounded-2xl border bg-card px-10 py-8 text-center">
                        <CalendiaMark className="size-28" />
                        <CalendiaWordmark className="text-3xl" />
                        <p className="text-sm font-medium text-brand-leaf">calêndula + calendário</p>
                        <p className="max-w-56 text-sm text-muted-foreground leading-relaxed">
                            A flor que lembra cuidado, e a agenda que organiza a rotina do consultório.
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
                <SectionTitle title="Quem está por trás" />
                <div className="flex flex-col items-center gap-6 rounded-2xl bg-card p-6 text-center text-card-foreground sm:flex-row sm:items-center sm:p-8 sm:text-left">
                    <img
                        src={lucasPhoto}
                        alt="Foto de Lucas Machado"
                        width={112}
                        height={112}
                        loading="lazy"
                        className="size-28 shrink-0 rounded-full object-cover ring-4 ring-brand-petal/20"
                    />
                    <div className="space-y-3">
                        <div className="space-y-1">
                            <p className="text-lg font-semibold">Lucas Machado</p>
                            <p className="text-sm text-muted-foreground">Desenvolvedor da Calendia</p>
                        </div>
                        <ul className="space-y-2 text-left">
                            <li className="flex gap-3 text-sm">
                                <GraduationCap className="mt-0.5 size-4 shrink-0 text-brand-leaf" aria-hidden="true" />
                                <span className="text-muted-foreground">
                                    Graduação em Análise e Desenvolvimento de Sistemas · UFPR
                                </span>
                            </li>
                            <li className="flex gap-3 text-sm">
                                <GraduationCap className="mt-0.5 size-4 shrink-0 text-brand-leaf" aria-hidden="true" />
                                <span className="text-muted-foreground">
                                    Especialização em Inteligência Artificial Aplicada · UFPR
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
                    title="Como o projeto evolui"
                    subtitle="O objetivo é construir o sistema ouvindo quem atende. Para isso, um ciclo se repete toda semana."
                />
                <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {cycle.map(({ icon: Icon, title, description }, index) => (
                        <li key={title} className="relative rounded-xl border bg-card p-5 space-y-3">
                            <div className="flex items-center gap-3">
                                <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">
                                    {index + 1}
                                </span>
                                <Icon className="size-5 text-brand-leaf" aria-hidden="true" />
                            </div>
                            <h3 className="font-semibold">{title}</h3>
                            <p className="text-sm text-muted-foreground leading-relaxed">{description}</p>
                        </li>
                    ))}
                </ol>
            </LandingSection>
        </>
    );
}
