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
import { Link } from "react-router-dom";
import { HeroCarousel } from "./hero-carousel";
import { HeroMeadow } from "./hero-meadow";

const features = [
    {
        icon: Calendar,
        title: "Agendamento",
        description:
            "Calendário com visão diária, semanal e mensal. Traga os eventos do Google Agenda e revise antes de importar.",
    },
    {
        icon: Users,
        title: "Pacientes",
        description:
            "Cadastro completo de pacientes, histórico clínico, linha do tempo de prontuários e acesso rápido às informações.",
    },
    {
        icon: FileText,
        title: "Prontuário",
        description:
            "Registros clínicos com status de rascunho ou finalizado, anexo de PDFs e histórico organizado por sessão.",
    },
    {
        icon: BarChart3,
        title: "Financeiro",
        description:
            "Controle de fluxo de caixa, lançamentos de receitas e despesas, gráficos e importação via CSV.",
    },
    {
        icon: FolderOpen,
        title: "Documentos",
        description:
            "Biblioteca de documentos e modelos em PDF com upload, visualização, download e edição de metadados.",
    },
    {
        icon: Building2,
        title: "Clínicas",
        description:
            "Gerencie vínculos com clínicas compartilhadas e visualize agendamentos dos demais profissionais.",
    },
];

const featureTones = [
    "bg-brand-petal/15 text-primary",
    "bg-brand-leaf/15 text-brand-leaf",
    "bg-brand-petal-light/25 text-brand-core dark:text-brand-petal-light",
];

const securityItems = [
    {
        icon: KeyRound,
        title: "Dados dos pacientes criptografados",
        description:
            "Nome, CPF, prontuários, documentos e dados financeiros dos seus pacientes são criptografados antes de serem salvos. Apenas você, autenticado na plataforma, consegue visualizá-los.",
    },
    {
        icon: ShieldCheck,
        title: "Cada psicólogo vê só o que é seu",
        description:
            "Seus pacientes, prontuários e registros financeiros são completamente isolados dos demais usuários da plataforma. Nenhum outro profissional tem acesso aos seus dados.",
    },
    {
        icon: Server,
        title: "Backup diário automático",
        description:
            "Seus dados são copiados automaticamente todos os dias. Se precisar, você pode baixar uma cópia completa a qualquer momento em Perfil → Exportar meus dados.",
    },
    {
        icon: FolderOpen,
        title: "Arquivos sempre privados",
        description:
            "Documentos e PDFs clínicos ficam em armazenamento seguro e são acessíveis apenas por links temporários gerados no momento do acesso — nunca ficam expostos publicamente.",
    },
];

const norms: { icon: LucideIcon; title: string; description: string }[] = [
    {
        icon: Scale,
        title: "LGPD",
        description: "Lei nº 13.709/2018. Dados de saúde são sensíveis; você pode acessar, copiar e apagar os seus.",
    },
    {
        icon: Globe,
        title: "Marco Civil da Internet",
        description: "Lei nº 12.965/2014. Privacidade das comunicações e proteção dos dados de quem usa a internet.",
    },
    {
        icon: BookOpen,
        title: "Código de Ética do Psicólogo",
        description: "Resolução CFP nº 010/2005. O sigilo vale também para o que fica guardado no sistema.",
    },
    {
        icon: FileText,
        title: "Resolução CFP nº 001/2009",
        description: "Registro documental obrigatório (prontuário), com guarda mínima de 5 anos.",
    },
];

const faqItems = [
    {
        question: "A Calendia é gratuita?",
        answer:
            "Durante o beta, sim: não há cobrança para cadastro ou uso dos módulos. Depois do beta, a Calendia terá um valor acessível, pensado para cobrir os custos de manter o sistema no ar. O valor e a data são combinados com quem participa do beta e avisados com antecedência.",
    },
    {
        question: "Preciso instalar algum programa?",
        answer:
            "Não. A Calendia roda inteiramente no navegador — Chrome, Firefox, Edge ou Safari atualizado. Se preferir, dá para instalar a Calendia como aplicativo no computador, pelo menu do Chrome, Edge ou Safari.",
    },
    {
        question: "Meus dados ficam visíveis para outros psicólogos?",
        answer:
            "Não. Cada psicólogo enxerga somente seus próprios pacientes, prontuários, transações e documentos.",
    },
    {
        question: "Posso usar junto com minha clínica?",
        answer:
            "Sim. O módulo de Clínicas permite vincular profissionais a uma clínica por e-mail. Após o vínculo, você pode visualizar os agendamentos dos demais membros naquele espaço.",
    },
    {
        question: "Como faço para importar meus dados financeiros existentes?",
        answer:
            "O módulo Financeiro aceita importação de dados financeiros. Basta exportar do seu sistema atual no formato .csv e importar na tela de transações.",
    },
    {
        question: "Existe integração com o Google Agenda?",
        answer:
            "Sim, para trazer eventos do Google para a Calendia. No módulo de Agendamento você conecta sua conta Google e revisa os eventos antes de importar. A Calendia só lê a sua agenda do Google: os agendamentos criados aqui não são enviados para lá.",
    },
];

function FaqItem({ question, answer }: { question: string; answer: string }) {
    const [open, setOpen] = useState(false);
    return (
        <div className="border rounded-lg overflow-hidden">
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
    return (
        <>
            <section className="relative overflow-hidden">
                <div className="mx-auto grid max-w-5xl items-center gap-14 px-6 pt-14 pb-20 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:pt-20 lg:pb-24">
                    <div className="text-center lg:text-left">
                        <p className="mb-5 inline-flex items-center gap-2 rounded-full bg-highlight px-3 py-1 text-xs font-medium text-highlight-foreground">
                            <span className="size-1.5 rounded-full bg-brand-petal" aria-hidden="true" />
                            Beta fechado · gratuito nesta fase
                        </p>
                        <h1 className="mb-5 text-4xl font-bold leading-tight tracking-tight sm:text-5xl">
                            Gerencie seu consultório, com a <span className="text-primary">sua identidade</span>
                        </h1>
                        <p className="mb-8 text-lg leading-relaxed text-muted-foreground">
                            Agendamento, prontuários, financeiro e documentos em um só lugar.
                            Simples, seguro e feito para psicólogas.
                        </p>
                        <div className="flex flex-col items-center justify-center gap-3 sm:flex-row lg:justify-start">
                            <Button asChild size="lg" className="gap-2">
                                <a href={BETA_FORM_URL} target="_blank" rel="noopener noreferrer">
                                    Quero participar do beta
                                    <ArrowRight className="size-4" />
                                </a>
                            </Button>
                            <Button asChild size="lg" variant="outline">
                                <Link to="/login">Já tenho uma conta</Link>
                            </Button>
                        </div>
                    </div>

                    <div className="relative mx-auto w-full max-w-md pt-28">
                        <HeroMeadow className="absolute inset-x-2 top-0 h-[7.75rem]" />
                        <HeroCarousel />
                    </div>
                </div>
            </section>

            <section className="mx-auto max-w-5xl px-6 py-20">
                <div className="text-center mb-12">
                    <h2 className="text-2xl font-bold tracking-tight mb-2">Módulos integrados</h2>
                    <p className="text-muted-foreground">Cada recurso pensado para a rotina clínica real.</p>
                </div>
                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                    {features.map(({ icon: Icon, title, description }, index) => (
                        <div
                            key={title}
                            className="rounded-xl border bg-card p-6 space-y-3 hover:border-primary/40 transition-colors"
                        >
                            <div className="flex items-center gap-3">
                                <div
                                    className={`flex size-10 shrink-0 items-center justify-center rounded-lg ${featureTones[index % featureTones.length]}`}
                                >
                                    <Icon className="size-5" />
                                </div>
                                <h3 className="font-semibold">{title}</h3>
                            </div>
                            <p className="text-sm text-muted-foreground leading-relaxed">{description}</p>
                        </div>
                    ))}
                </div>
            </section>

            <section className="border-t bg-muted/30">
                <div className="mx-auto max-w-5xl px-6 py-20">
                    <div className="text-center mb-12">
                        <h2 className="text-2xl font-bold tracking-tight mb-2">Segurança dos dados</h2>
                        <p className="text-muted-foreground max-w-xl mx-auto">
                            Dados clínicos são sensíveis. Cada camada da Calendia foi pensada para
                            manter suas informações e as dos seus pacientes protegidas.
                        </p>
                    </div>
                    <div className="grid gap-6 sm:grid-cols-2">
                        {securityItems.map(({ icon: Icon, title, description }) => (
                            <div key={title} className="flex gap-4 rounded-xl border bg-card p-6">
                                <div className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary shrink-0">
                                    <Icon className="size-5" />
                                </div>
                                <div className="space-y-1">
                                    <h3 className="font-semibold text-sm">{title}</h3>
                                    <p className="text-sm text-muted-foreground leading-relaxed">{description}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                    <div className="mt-14 space-y-6">
                        <h3 className="text-center text-lg font-semibold">Leis e normas que guiam o sistema</h3>
                        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                            {norms.map(({ icon: Icon, title, description }) => (
                                <div key={title} className="rounded-xl border bg-card p-5 space-y-2">
                                    <div className="flex items-center gap-3">
                                        <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-accent text-accent-foreground">
                                            <Icon className="size-4" aria-hidden="true" />
                                        </div>
                                        <h4 className="text-sm font-semibold">{title}</h4>
                                    </div>
                                    <p className="text-sm text-muted-foreground leading-relaxed">{description}</p>
                                </div>
                            ))}
                        </div>
                        <p className="text-center text-sm text-muted-foreground">
                            Tudo por escrito na{" "}
                            <Link to="/politica-de-privacidade" className="text-primary underline-offset-4 hover:underline">
                                política de privacidade
                            </Link>{" "}
                            e nos{" "}
                            <Link to="/termos-de-uso" className="text-primary underline-offset-4 hover:underline">
                                termos de uso
                            </Link>
                            .
                        </p>
                    </div>
                </div>
            </section>

            <section className="border-t">
                <div className="mx-auto max-w-5xl px-6 py-20">
                    <div className="text-center mb-10">
                        <h2 className="text-2xl font-bold tracking-tight mb-2">Perguntas frequentes</h2>
                        <p className="text-muted-foreground">Dúvidas comuns antes de criar uma conta.</p>
                    </div>
                    <div className="space-y-3">
                        {faqItems.map((item) => (
                            <FaqItem key={item.question} {...item} />
                        ))}
                    </div>
                </div>
            </section>

        </>
    );
}
