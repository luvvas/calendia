const ptBR = {
    auth: {
        required: "Você precisa estar autenticado para acessar este recurso.",
        featureUnavailable: "Este recurso ainda não está disponível para a sua conta.",
        exportSignIn: "Entre na sua conta para exportar os dados.",
        betaInviteRequired: "O cadastro está liberado só para convidados do beta. Use o mesmo e-mail que você informou no formulário de inscrição.",
        wrongPassword: "A senha atual está incorreta.",
        emailInUse: "Este e-mail já é usado por outra conta na Calendia.",
    },
    recordIssue: {
        invalid: "Confira os dados do pedido e o período.",
        empty: "Nenhum registro finalizado ou documento encontrado para emitir.",
    },
    rateLimit: {
        feedback: "Você já enviou muitos feedbacks hoje. Tente novamente amanhã.",
        recordIssue: "Muitas emissões seguidas. Tente novamente em 1 hora.",
        signIn: "Muitas tentativas de login. Tente novamente em 15 minutos.",
        passwordReset: "Muitas solicitações de recuperação de senha. Tente novamente em 1 hora.",
        changePassword: "Muitas tentativas de troca de senha. Tente novamente em 15 minutos.",
        changeEmail: "Muitas solicitações de troca de e-mail. Tente novamente em 1 hora.",
        export: "Muitas exportações seguidas. Tente novamente em 1 hora.",
        default: "Muitas requisições. Tente novamente em instantes.",
    },
    form: {
        copyTitle: "{{title}} (cópia)",
        archived: "Este formulário está arquivado. Desarquive para enviar.",
        alreadyAnswered: "Este formulário já foi respondido.",
    },
    notFound: {
        form: "Formulário não encontrado.",
        formRequest: "Envio não encontrado.",
        patient: "Paciente não encontrado.",
        appointment: "Agendamento não encontrado.",
        series: "Série não encontrada.",
        room: "Sala não encontrada.",
        clinic: "Clínica não encontrada.",
        clinicOrPermission: "Clínica não encontrada ou sem permissão.",
        invite: "Convite não encontrado.",
        file: "Arquivo não encontrado.",
        document: "Documento não encontrado.",
        record: "Registro não encontrado",
        payment: "Pagamento não encontrado.",
        openCharge: "Cobrança em aberto não encontrada.",
    },
    validation: {
        time: "Use o formato HH:MM",
        timeShort: "Use HH:MM",
        shiftEnd: "O fim do turno deve ser depois do início",
        email: "E-mail inválido",
        cpf: "CPF inválido",
        date: "Data inválida",
        state: "UF inválida",
        httpUrl: "Apenas URLs http(s) são aceitas.",
        pdfOnly: "Apenas arquivos PDF são aceitos.",
        fileTooLarge: "O arquivo deve ter no máximo 10MB.",
    },
    appointment: {
        missedCannotMove: "Uma falta não pode mudar de dia ou horário. Crie um novo agendamento.",
        endAfterStart: "O fim da sessão deve ser depois do início.",
        timeRange: "{{start}} às {{end}}",
        roomConflict: "das {{start}} às {{end}} ({{who}})",
        ownSession: "sua sessão",
        roomBusy: "A sala já está ocupada {{conflicts}}. Escolha outra sala ou outro horário.",
        sessionConflict: "já existe sessão das {{ranges}}",
        outsideSchedule: "o horário está fora do seu expediente",
        confirmOne: "Confirme o agendamento: {{first}}.",
        confirmTwo: "Confirme o agendamento: {{first}} e {{second}}.",
        moreDates: "{{dates}} e mais {{more}}",
        roomBusyDates_one: "A sala já está ocupada em {{count}} data ({{dates}}). Escolha outra sala, outro horário ou pule essas datas.",
        roomBusyDates_other: "A sala já está ocupada em {{count}} datas ({{dates}}). Escolha outra sala, outro horário ou pule essas datas.",
        confirmDates: "Confirme o agendamento: {{busy}} de {{total}} datas batem com outros horários ou ficam fora do seu expediente ({{dates}}).",
        repeatRequired: "Informe o número de semanas ou a data final.",
        extendWeeks: "Informe quantas semanas a série ganha.",
        seriesRange: "A data final deve ser depois da primeira sessão e no máximo {{max}} semanas depois.",
        noDatesLeft: "Nenhuma data sobrou para agendar.",
    },
    google: {
        linkExpired: "Link de conexão inválido ou expirado. Clique em conectar novamente.",
        notConnected: "A Agenda do Google não está conectada. Conecte novamente para sincronizar.",
        readFailed: "Não foi possível ler a Agenda do Google. Tente novamente em instantes.",
        connectFailed: "Falha ao conectar com o Google Calendar. Tente novamente.",
        untitled: "Sem título",
    },
    billing: {
        selectCharge: "Selecione ao menos uma cobrança.",
        chargeNotOpen: "Alguma cobrança selecionada não está mais em aberto. Atualize a tela e tente de novo.",
        priceRequired: "Informe o valor da sessão deste paciente para cobrar.",
        linkedToPayment: "Esta receita veio de um pagamento de sessões. Para corrigir, desfaça o pagamento na aba Financeiro do paciente.",
    },
    clinic: {
        ownerCannotLeave: "O dono não pode sair da própria clínica. Exclua a clínica, se for o caso.",
        ownerCannotRemoveSelf: "O dono não pode se remover da própria clínica.",
    },
    record: {
        finalizedUpdate: "Registros finalizados não podem ser alterados.",
        finalizedDelete: "Registros finalizados não podem ser excluídos.",
        emptyFinalize: "Escreva o texto ou anexe um PDF antes de assinar.",
        fileDeleteFailed: "O PDF não pôde ser apagado agora, então nada foi alterado. Tente de novo.",
        unreadable: "Não foi possível ler este registro. Para não perder o conteúdo, ele não pode ser editado nem assinado. Fale com o suporte.",
    },
    email: {
        greeting: "Olá!",
        changeVerification: {
            subject: "Confirme seu novo e-mail — Calendia",
            title: "Confirme seu novo e-mail",
            openLink: "Para confirmar, abra o link abaixo:",
            button: "Confirmar novo e-mail",
            expires: "A troca só vale depois da confirmação. O link expira em 1 hora.",
            ignore: "Se você não pediu essa troca, ignore este e-mail.",
        },
        changeRequested: "Foi pedida a troca do e-mail de acesso da sua conta na {{brand}} para {{email}}.",
        changeNotice: {
            subject: "Pedido de troca do e-mail da sua conta — Calendia",
            title: "Pedido de troca de e-mail",
            pending: "A troca só vale depois que alguém confirmar pelo link enviado ao novo endereço.",
            wasYou: "Se foi você, não precisa fazer nada.",
            notYou: "Se não foi você, troque sua senha no Perfil, em Segurança, e escreva para {{contact}}.",
        },
        passwordReset: {
            subject: "Redefinição de senha — Calendia",
            title: "Redefinição de senha",
            text: `Clique no link abaixo para redefinir sua senha:

{{url}}

Se você não solicitou isso, ignore este email. O link expira em 1 hora.`,
            intro: "Recebemos uma solicitação para redefinir a senha da sua conta na {{brand}}.",
            button: "Redefinir senha",
            ignore: "Se você não solicitou a redefinição de senha, ignore este email. Seu acesso permanece protegido.",
            expires: "O link expira em 1 hora.",
        },
    },
    export: {
        document: 'Documento "{{title}}" ({{day}})',
        record: 'Prontuário "{{title}}" ({{day}})',
        readme: `Exportação dos seus dados na Calendia
Gerada em {{exportedAt}} (UTC).

dados.json
  Todos os dados da conta em JSON: perfil, pacientes, prontuários, documentos,
  agendamentos, lançamentos financeiros, cobranças, pagamentos, formulários e respostas.
  Os campos "arquivo" apontam para o PDF correspondente dentro deste .zip.

arquivos/pacientes/<paciente>/prontuario/
  PDFs anexados aos registros de prontuário de cada paciente.
arquivos/pacientes/<paciente>/documentos/
  PDFs dos documentos ligados a cada paciente.
arquivos/documentos-gerais/
  PDFs dos documentos sem paciente (modelos, por exemplo).

Este arquivo contém dados de saúde dos seus pacientes. Guarde-o em local seguro
e apague as cópias de que não precisar mais.`,
        missing: `Arquivos que não puderam ser incluídos (não foram encontrados no armazenamento):
{{items}}
Se precisar deles, escreva para contato@calendia.app.br.`,
    },
} as const;

export default ptBR;
