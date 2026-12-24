import type { FormAnswers, FormInput } from "../lib/form-questions";

export type DemoForm = FormInput & { key: string };

export const DEMO_FORMS: DemoForm[] = [
    {
        key: "diario",
        title: "Diário da semana",
        questions: [
            { id: "semana", type: "texto", label: "Como foi a sua semana?", required: true },
            { id: "ansiedade", type: "escala", label: "Quanta ansiedade você sentiu?", required: true },
            { id: "sono", type: "sim_nao", label: "Você dormiu bem?", required: false },
            { id: "humor", type: "escolha", label: "Como está o seu humor hoje?", required: false, options: ["Bom", "Regular", "Ruim"] },
        ],
    },
    {
        key: "antes-da-sessao",
        title: "Antes da nossa sessão",
        questions: [
            { id: "assunto", type: "texto", label: "Sobre o que você gostaria de falar na próxima sessão?", required: true },
            { id: "urgencia", type: "escala", label: "Quanto esse assunto está pesando para você?", required: true },
            { id: "combinado", type: "escolha", label: "Você conseguiu fazer o que combinamos?", required: false, options: ["Sim", "Em parte", "Ainda não"] },
        ],
    },
    {
        key: "pensamentos",
        title: "Registro de pensamentos",
        questions: [
            { id: "situacao", type: "texto", label: "O que aconteceu? Onde você estava e com quem?", required: true },
            { id: "pensamento", type: "texto", label: "O que passou pela sua cabeça naquele momento?", required: true },
            { id: "emocao", type: "escolha", label: "Qual emoção foi mais forte?", required: true, options: ["Tristeza", "Ansiedade", "Raiva", "Culpa", "Vergonha", "Outra"] },
            { id: "intensidade", type: "escala", label: "Qual foi a intensidade dessa emoção?", required: true },
            { id: "alternativa", type: "texto", label: "Existe outra forma de olhar para essa situação?", required: false },
        ],
    },
    {
        key: "sono",
        title: "Sono e rotina",
        questions: [
            { id: "horas", type: "escolha", label: "Quantas horas você dormiu por noite, em média?", required: true, options: ["Menos de 5", "De 5 a 6", "De 7 a 8", "Mais de 8"] },
            { id: "descanso", type: "escala", label: "Quanto você se sentiu descansado ao acordar?", required: true },
            { id: "tela", type: "sim_nao", label: "Você usou o celular na cama antes de dormir?", required: true },
            { id: "atrapalhou", type: "texto", label: "O que mais atrapalhou o seu sono?", required: false },
        ],
    },
    {
        key: "primeira-conversa",
        title: "Antes da primeira consulta",
        questions: [
            { id: "motivo", type: "texto", label: "O que fez você buscar terapia agora?", required: true },
            { id: "experiencia", type: "sim_nao", label: "Você já fez terapia antes?", required: true },
            { id: "medicacao", type: "texto", label: "Você toma algum medicamento? Se sim, qual?", required: false },
            { id: "expectativa", type: "texto", label: "O que você espera da terapia?", required: false },
        ],
    },
];

export type DemoAnswer = { key: string; form: string; daysAgo: number; answers: FormAnswers };

export const DEMO_ANSWERS: DemoAnswer[] = [
    {
        key: "diario-1",
        form: "diario",
        daysAgo: 21,
        answers: { semana: "Foi uma semana pesada no trabalho. Quase não saí de casa.", ansiedade: 8, sono: false, humor: "Ruim" },
    },
    {
        key: "diario-2",
        form: "diario",
        daysAgo: 14,
        answers: { semana: "Melhorou um pouco. Voltei a caminhar duas vezes.", ansiedade: 6, sono: false, humor: "Regular" },
    },
    {
        key: "diario-3",
        form: "diario",
        daysAgo: 7,
        answers: { semana: "Consegui descansar no domingo e encontrei uma amiga.", ansiedade: 4, sono: true, humor: "Bom" },
    },
    {
        key: "pensamentos-1",
        form: "pensamentos",
        daysAgo: 10,
        answers: {
            situacao: "Minha chefe pediu para conversar no fim do dia.",
            pensamento: "Achei que ia ser demitida.",
            emocao: "Ansiedade",
            intensidade: 9,
            alternativa: "Ela podia só querer falar do projeto novo, e era isso mesmo.",
        },
    },
];
