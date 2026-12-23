const landing = {
    tabs: {
        home: "Início",
        features: "Funcionalidades",
        about: "Sobre",
    },
    header: {
        signIn: "Entrar",
        haveInvitation: "Tenho convite",
    },
    footer: {
        tagline: "Gestão clínica para psicólogas brasileiras.",
        privacy: "Privacidade",
        terms: "Termos",
    },
    hero: {
        badge: "Beta fechado · gratuito nesta fase",
        title: "Gerencie seu consultório, com a <highlight>sua identidade</highlight>",
        description:
            "Agendamento, prontuários, financeiro e documentos em um só lugar. Simples, seguro e feito para psicólogas.",
        joinBeta: "Quero participar do beta",
        haveAccount: "Já tenho uma conta",
        carousel: {
            role: "carrossel",
            label: "Funcionalidades da Calendia",
        },
        schedule: {
            title: "Sessões de hoje",
            date: "Terça-feira, 15 de dezembro",
            action: "Nova sessão",
            individual: "Sessão individual",
            couple: "Terapia de casal",
            assessment: "Avaliação psicológica",
            chipTitle: "Lembrete enviado",
            chipDetail: "Sessão de amanhã",
        },
        record: {
            title: "Registro de sessão",
            subtitle: "Ana Beatriz · sessão 12",
            action: "Finalizar",
            complaint: "Queixa principal",
            progress: "Evolução",
            anxiety: "Ansiedade",
            sleep: "Sono",
            chipTitle: "Prontuário salvo",
            chipDetail: "Criptografado",
        },
        finance: {
            title: "Receitas do mês",
            month: "Dezembro de 2026",
            action: "Lançar",
            comparison: "+12% em relação a novembro",
            months: {
                jul: "jul",
                aug: "ago",
                sep: "set",
                oct: "out",
                nov: "nov",
                dec: "dez",
            },
            chipTitle: "Pagamento recebido",
            chipDetail: "R$ 219,00 via Pix",
        },
        call: {
            title: "Teleconsulta",
            action: "Entrar",
            you: "Você",
            chipTitle: "Link enviado",
            chipDetail: "Sem instalar nada",
        },
    },
    modules: {
        title: "Módulos integrados",
        subtitle: "Cada recurso pensado para a rotina clínica real.",
        items: {
            appointments: {
                title: "Agendamento",
                description:
                    "Calendário com visão diária, semanal e mensal. Traga os eventos do Google Agenda e revise antes de importar.",
            },
            patients: {
                title: "Pacientes",
                description:
                    "Cadastro completo de pacientes, histórico clínico, linha do tempo de prontuários e acesso rápido às informações.",
            },
            records: {
                title: "Prontuário",
                description:
                    "Registros clínicos com status de rascunho ou finalizado, anexo de PDFs e histórico organizado por sessão.",
            },
            financial: {
                title: "Financeiro",
                description:
                    "Controle de fluxo de caixa, lançamentos de receitas e despesas, gráficos e importação via CSV.",
            },
            documents: {
                title: "Documentos",
                description:
                    "Biblioteca de documentos e modelos em PDF com upload, visualização, download e edição de metadados.",
            },
            clinics: {
                title: "Clínicas",
                description:
                    "Gerencie vínculos com clínicas compartilhadas e visualize agendamentos dos demais profissionais.",
            },
        },
    },
    security: {
        title: "Segurança dos dados",
        subtitle:
            "Dados clínicos são sensíveis. Cada camada da Calendia foi pensada para manter suas informações e as dos seus pacientes protegidas.",
        items: {
            encryption: {
                title: "Dados dos pacientes criptografados",
                description:
                    "Nome, CPF, prontuários, documentos e dados financeiros dos seus pacientes são criptografados antes de serem salvos. Apenas você, autenticado na plataforma, consegue visualizá-los.",
            },
            isolation: {
                title: "Cada psicólogo vê só o que é seu",
                description:
                    "Seus pacientes, prontuários e registros financeiros são completamente isolados dos demais usuários da plataforma. Nenhum outro profissional tem acesso aos seus dados.",
            },
            backup: {
                title: "Backup diário automático",
                description:
                    "Seus dados são copiados automaticamente todos os dias. Se precisar, você pode baixar uma cópia completa a qualquer momento em Perfil → Exportar meus dados.",
            },
            files: {
                title: "Arquivos sempre privados",
                description:
                    "Documentos e PDFs clínicos ficam em armazenamento seguro e são acessíveis apenas por links temporários gerados no momento do acesso — nunca ficam expostos publicamente.",
            },
        },
    },
    norms: {
        title: "Leis e normas que guiam o sistema",
        footnote:
            "Tudo por escrito na <privacy>política de privacidade</privacy> e nos <terms>termos de uso</terms>.",
        items: {
            lgpd: {
                title: "LGPD",
                description:
                    "Lei nº 13.709/2018. Dados de saúde são sensíveis; você pode acessar, copiar e apagar os seus.",
            },
            marcoCivil: {
                title: "Marco Civil da Internet",
                description:
                    "Lei nº 12.965/2014. Privacidade das comunicações e proteção dos dados de quem usa a internet.",
            },
            ethics: {
                title: "Código de Ética do Psicólogo",
                description: "Resolução CFP nº 010/2005. O sigilo vale também para o que fica guardado no sistema.",
            },
            records: {
                title: "Resolução CFP nº 001/2009",
                description: "Registro documental obrigatório (prontuário), com guarda mínima de 5 anos.",
            },
        },
    },
    faq: {
        title: "Perguntas frequentes",
        subtitle: "Dúvidas comuns antes de criar uma conta.",
        items: {
            free: {
                question: "A Calendia é gratuita?",
                answer: "Durante o beta, sim: não há cobrança para cadastro ou uso dos módulos. Depois do beta, a Calendia terá um valor acessível, pensado para cobrir os custos de manter o sistema no ar. O valor e a data são combinados com quem participa do beta e avisados com antecedência.",
            },
            install: {
                question: "Preciso instalar algum programa?",
                answer: "Não. A Calendia roda inteiramente no navegador — Chrome, Firefox, Edge ou Safari atualizado. Se preferir, dá para instalar a Calendia como aplicativo no computador, pelo menu do Chrome, Edge ou Safari.",
            },
            visibility: {
                question: "Meus dados ficam visíveis para outros psicólogos?",
                answer: "Não. Cada psicólogo enxerga somente seus próprios pacientes, prontuários, transações e documentos.",
            },
            clinic: {
                question: "Posso usar junto com minha clínica?",
                answer: "Sim. O módulo de Clínicas permite vincular profissionais a uma clínica por e-mail. Após o vínculo, você pode visualizar os agendamentos dos demais membros naquele espaço.",
            },
            importFinances: {
                question: "Como faço para importar meus dados financeiros existentes?",
                answer: "O módulo Financeiro aceita importação de dados financeiros. Basta exportar do seu sistema atual no formato .csv e importar na tela de transações.",
            },
            googleCalendar: {
                question: "Existe integração com o Google Agenda?",
                answer: "Sim, para trazer eventos do Google para a Calendia. No módulo de Agendamento você conecta sua conta Google e revisa os eventos antes de importar. A Calendia só lê a sua agenda do Google: os agendamentos criados aqui não são enviados para lá.",
            },
        },
    },
    tour: {
        title: "Veja o sistema em ação",
        subtitle: "Navegue pelos módulos e conheça a interface da Calendia.",
        goToSlide: "Ir para slide {{number}}",
        enlarge: "Ampliar tela do módulo {{module}}",
        screenshot: "Tela do módulo {{module}}",
        enlargedScreenshot: "Tela do módulo {{module}} ampliada",
        enlarged: "Tela ampliada",
        reminderAddress: "E-mail recebido pelo paciente",
        slides: {
            appointments: {
                title: "Agendamento",
                subtitle: "Sua semana organizada em poucos cliques",
                description:
                    "Crie a série semanal de uma vez, arraste a sessão para remarcar e veja os horários livres do dia. Se houver conflito, a Calendia avisa antes de salvar.",
            },
            reminder: {
                title: "Lembrete por e-mail",
                subtitle: "Menos faltas, sem você precisar lembrar",
                description:
                    "O paciente recebe um e-mail antes da sessão, com data, horário e o link da teleconsulta. Você escolhe a antecedência.",
            },
            onlineSession: {
                title: "Consulta Online",
                subtitle: "Videochamada pensada para a sessão",
                description:
                    "O paciente entra por um link, sem instalar nada. Durante a sessão, use o chat, desenhe no quadro e compartilhe a tela. As mensagens do chat não ficam salvas.",
            },
            patients: {
                title: "Pacientes",
                subtitle: "Cadastro e histórico completos",
                description:
                    "Gerencie todos os seus pacientes em um só lugar. Acesse informações de contato, histórico de atendimentos e linha do tempo clínica com rapidez.",
            },
            records: {
                title: "Prontuário",
                subtitle: "Registros clínicos organizados por sessão",
                description:
                    "Escreva prontuários com status de rascunho ou finalizado. Anexe PDFs, organize por data e mantenha o histórico clínico seguro e acessível.",
            },
            charges: {
                title: "Cobranças",
                subtitle: "Saiba quem pagou e quem falta pagar",
                description:
                    "A sessão concluída vira cobrança no valor combinado com o paciente. Registre o pagamento, abra a cobrança no WhatsApp com o Pix copia e cola e imprima o recibo.",
            },
            financial: {
                title: "Financeiro",
                subtitle: "Receitas e despesas do consultório",
                description:
                    "Acompanhe receitas e despesas, visualize gráficos de fluxo de caixa e importe lançamentos via CSV para manter suas finanças organizadas.",
            },
            clinics: {
                title: "Clínicas",
                subtitle: "Salas compartilhadas sem choque de horário",
                description:
                    "Cadastre as salas da clínica e convide as colegas. A mesma sala não é reservada duas vezes no mesmo horário, e ninguém vê os dados dos pacientes das outras.",
            },
            documents: {
                title: "Documentos",
                subtitle: "Biblioteca de modelos e arquivos PDF",
                description:
                    "Armazene contratos, modelos de anamnese e outros documentos PDF. Visualize, baixe e edite metadados diretamente na plataforma.",
            },
            home: {
                title: "Início",
                subtitle: "O dia do consultório em uma tela",
                description:
                    "Ao entrar, você vê as próximas sessões, os pagamentos pendentes, os aniversariantes e os prontuários que ainda faltam finalizar.",
            },
        },
    },
    extras: {
        title: "E ainda tem mais",
        items: {
            googleCalendar: {
                title: "Eventos do Google Agenda",
                description:
                    "Conecte sua conta e revise os eventos antes de importar. A Calendia só lê a sua agenda do Google, nunca altera.",
            },
            spreadsheet: {
                title: "Financeiro no Excel",
                description:
                    "Exporte as transações do mês em CSV, com os totais prontos para abrir no Excel ou no LibreOffice.",
            },
            ownership: {
                title: "Seus dados são seus",
                description: "Baixe tudo em um arquivo .zip quando quiser, com os PDFs de documentos e prontuários.",
            },
        },
    },
    about: {
        title: "Sobre a <highlight>Calendia</highlight>",
        intro: "A <strong>Calendia</strong> é um sistema de gestão para o consultório de psicologia: agenda, pacientes, prontuário, financeiro, documentos, clínicas e videochamada, tudo no navegador. Está em beta fechado e é gratuito nesta fase; depois, terá um valor acessível, pensado para cobrir os custos, e não para dar lucro.",
        origin: "Ela nasceu de dois fatores: a necessidade real de psicólogas e psicólogos brasileiros terem uma ferramenta prática para a rotina do consultório, e a vontade de construir algo com impacto na comunidade, resolvendo um problema genuíno em vez de um projeto de portfólio. Hoje, agenda no celular, prontuário no caderno, financeiro na planilha e conversa no WhatsApp ficam cada um em um lugar diferente. A proposta é juntar tudo isso.",
        nameOrigin: "calêndula + calendário",
        nameMeaning: "A flor que lembra cuidado, e a agenda que organiza a rotina do consultório.",
        team: {
            title: "Quem está por trás",
            photo: "Foto de {{name}}",
            role: "Desenvolvedor da Calendia",
            degree: "Graduação em Análise e Desenvolvimento de Sistemas · UFPR",
            postgraduate: "Especialização em Inteligência Artificial Aplicada · UFPR",
        },
        cycle: {
            title: "Como o projeto evolui",
            subtitle:
                "O objetivo é construir o sistema ouvindo quem atende. Para isso, um ciclo se repete toda semana.",
            items: {
                conversations: {
                    title: "Conversas semanais",
                    description:
                        "Toda semana, uma conversa com psicólogas e psicólogos que ainda não usam a Calendia, para entender rotinas e dores diferentes.",
                },
                priorities: {
                    title: "Prioridades no grupo do beta",
                    description: "Quem participa do beta ajuda a decidir o que vem primeiro.",
                },
                building: {
                    title: "Construção",
                    description: "O que foi combinado é desenvolvido e colocado no ar, com aviso do que mudou.",
                },
                feedback: {
                    title: "Uso e retorno",
                    description:
                        "O grupo usa no dia a dia e conta o que funciona e o que não. E o ciclo recomeça.",
                },
            },
        },
    },
    legal: {
        updatedAt: "Última atualização: {{date}}",
        backToHome: "← Voltar para o início",
        privacyPolicy: {
            title: "Política de Privacidade",
            date: "dezembro de 2026",
        },
        termsOfUse: {
            title: "Termos de Uso",
            date: "dezembro de 2026",
        },
    },
} as const;

export default landing;
