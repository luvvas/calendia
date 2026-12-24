export type DemoRecord = { title: string; text: string };

export const INTAKE_NOTES: DemoRecord[] = [
    {
        title: "Anamnese inicial",
        text: "Procura atendimento por ansiedade no trabalho, com início há cerca de seis meses, após mudança de função. Relata dificuldade para dormir e irritação no fim do dia.\n\nNão faz uso de medicação. Tem boa rede de apoio familiar. Primeira experiência em psicoterapia.\n\nCombinados: sessões semanais, sigilo e política de faltas explicados.",
    },
    {
        title: "Anamnese inicial",
        text: "Busca terapia depois do fim de um relacionamento de oito anos. Descreve tristeza frequente, choro e pouca vontade de encontrar amigos.\n\nMantém o trabalho e a alimentação. Já fez terapia por um ano, com boa lembrança do processo.\n\nObjetivo inicial: retomar a rotina e entender o que espera das próximas relações.",
    },
    {
        title: "Anamnese inicial",
        text: "Vem por indicação do médico, com queixa de cansaço e preocupação constante com a saúde dos pais, de quem cuida.\n\nRelata pouco tempo para si e culpa quando descansa. Dorme em média seis horas por noite.\n\nObjetivo inicial: dividir os cuidados com a família e reservar um horário semanal de descanso.",
    },
];

export const PROGRESS_NOTES: DemoRecord[] = [
    {
        title: "Evolução: rotina de sono",
        text: "Relata melhora parcial do sono depois de deixar o celular fora do quarto. Ainda acorda de madrugada em véspera de reunião.\n\nTrabalhamos a relação entre a preocupação com o dia seguinte e o despertar. Combinado: anotar as preocupações antes de deitar.",
    },
    {
        title: "Evolução: limites no trabalho",
        text: "Conseguiu recusar uma tarefa fora do horário pela primeira vez. Sentiu culpa, mas percebeu que não houve consequência.\n\nExploramos de onde vem a ideia de que precisa estar sempre disponível. Segue como tema da próxima sessão.",
    },
    {
        title: "Evolução: conversa em família",
        text: "Trouxe a conversa que teve com a irmã no fim de semana. Avalia que falou o que precisava, sem a discussão de costume.\n\nRetomamos o que ajudou desta vez: escolher o momento e dizer o que sentia, sem acusar.",
    },
    {
        title: "Evolução: retomada de atividades",
        text: "Voltou a frequentar a aula de música, parada havia um ano. Conta com animação e se surpreende com isso.\n\nRelacionamos o afastamento das atividades de que gosta com os períodos de maior tristeza. Combinado: manter a aula nas próximas semanas.",
    },
    {
        title: "Evolução: preocupação com o futuro",
        text: "Sessão centrada no medo de tomar a decisão errada sobre a mudança de cidade. Descreve pensamentos repetidos à noite.\n\nSeparamos o que já pode ser decidido agora do que ainda depende de informação. Saiu com duas perguntas para levar à família.",
    },
    {
        title: "Evolução: luto",
        text: "Falou da avó pela primeira vez desde o falecimento. Chorou e disse sentir alívio por poder falar do assunto.\n\nAcolhimento e espaço para as lembranças. Combinado: trazer uma foto na próxima sessão, se quiser.",
    },
];

export const SESSION_NOTES = [
    "Prefere aviso por mensagem se houver atraso.",
    "Trazer o contrato para assinar.",
    "Retomar o combinado da última sessão.",
    "Pediu para confirmar o horário na véspera.",
];

export type DemoDocument = { title: string; type: "contrato" | "materiais" | "formulario" | "outro"; body: string[] };

export const TEMPLATES: DemoDocument[] = [
    {
        title: "Contrato de prestação de serviços",
        type: "contrato",
        body: [
            "Este contrato trata do atendimento psicológico em sessões semanais de 50 minutos, em dia e horário combinados entre as partes.",
            "O valor da sessão e a forma de pagamento são definidos no início do acompanhamento e revistos uma vez por ano.",
            "Faltas avisadas com menos de 24 horas de antecedência podem ser cobradas.",
        ],
    },
    {
        title: "Termo de consentimento para atendimento online",
        type: "contrato",
        body: [
            "O atendimento online acontece por vídeo, em ambiente reservado dos dois lados.",
            "As sessões não são gravadas. Se a conexão cair, a sessão é retomada ou remarcada.",
            "Em situação de urgência, o contato indicado pelo paciente poderá ser acionado.",
        ],
    },
    {
        title: "Roteiro de anamnese",
        type: "formulario",
        body: [
            "1. O que trouxe você até aqui? Desde quando?",
            "2. Como estão o sono, a alimentação e a rotina?",
            "3. Quem faz parte da sua rede de apoio?",
            "4. Você já fez terapia ou toma algum medicamento?",
            "5. O que você espera deste acompanhamento?",
        ],
    },
    {
        title: "Guia de higiene do sono",
        type: "materiais",
        body: [
            "Procure deitar e levantar nos mesmos horários, inclusive no fim de semana.",
            "Evite telas na última hora antes de dormir e deixe o celular fora do quarto.",
            "Se não conseguir dormir em 20 minutos, levante, faça algo calmo e volte quando sentir sono.",
        ],
    },
    {
        title: "Exercício de respiração",
        type: "materiais",
        body: [
            "Sente-se com os pés no chão e apoie as costas.",
            "Inspire pelo nariz contando até quatro. Solte o ar pela boca contando até seis.",
            "Repita por três minutos. Se sentir tontura, volte a respirar normalmente.",
        ],
    },
];

export const attendanceStatement = (patientName: string): DemoDocument => ({
    title: "Declaração de comparecimento",
    type: "outro",
    body: [
        `Declaro, para os devidos fins, que ${patientName} compareceu a atendimento psicológico nesta data.`,
        "Esta declaração não informa o motivo do atendimento.",
    ],
});

export const contractFor = (patientName: string): DemoDocument => ({
    ...TEMPLATES[0],
    body: [`Contratante: ${patientName}.`, ...TEMPLATES[0].body],
});

export type DemoSession = { weeksAgo: number; status: "completed" | "cancelled"; record?: DemoRecord };

export const DEMO_SESSIONS: DemoSession[] = [
    {
        weeksAgo: 6,
        status: "completed",
        record: {
            title: "Anamnese inicial",
            text: "Marina, 34 anos, analista de projetos. Procura terapia por ansiedade no trabalho, que piorou há quatro meses, com a chegada de uma nova chefia.\n\nRelata aperto no peito antes de reuniões, sono ruim e afastamento das amigas. Não faz uso de medicação. Primeira experiência em psicoterapia.\n\nCombinados: sessões semanais, sigilo, política de faltas e um diário curto antes de cada sessão.",
        },
    },
    {
        weeksAgo: 5,
        status: "completed",
        record: {
            title: "Evolução: medo de errar",
            text: "Descreve uma semana de revisar e-mails várias vezes antes de enviar. Associa ao medo de ser criticada.\n\nLembrou de cobranças parecidas na época da escola. Começamos a identificar os pensamentos que aparecem antes da ansiedade.",
        },
    },
    { weeksAgo: 4, status: "cancelled" },
    {
        weeksAgo: 3,
        status: "completed",
        record: {
            title: "Evolução: semana difícil",
            text: "No diário, marcou ansiedade 8 e contou que quase não saiu de casa. Na sessão, diz que se cobrou até por ter desmarcado o encontro anterior.\n\nConversamos sobre o peso da semana no trabalho. Combinado: duas caminhadas curtas, sem meta de tempo.",
        },
    },
    {
        weeksAgo: 2,
        status: "completed",
        record: {
            title: "Evolução: volta das caminhadas",
            text: "Fez as duas caminhadas combinadas. Ansiedade 6 no diário. O sono continua ruim, com despertares de madrugada.\n\nApresentei o registro de pensamentos para usar quando a ansiedade subir. Combinado: preencher uma vez até a próxima sessão.",
        },
    },
    {
        weeksAgo: 1,
        status: "completed",
        record: {
            title: "Evolução: a conversa com a chefe",
            text: "Trouxe o registro de pensamentos: a chefe pediu uma conversa e Marina teve certeza de que seria demitida. Era sobre um projeto novo.\n\nReconheceu o padrão de imaginar o pior desfecho. Ansiedade 4 no diário, dormiu melhor e encontrou uma amiga no domingo.\n\nPara a próxima sessão: como responder quando o pensamento aparecer de novo.",
        },
    },
];
