import type { Catalog } from "../types";

const es: Catalog = {
    auth: {
        required: "Debes iniciar sesión para acceder a este recurso.",
        featureUnavailable: "Esta función aún no está disponible para tu cuenta.",
        exportSignIn: "Inicia sesión para exportar tus datos.",
        betaInviteRequired: "El registro está abierto solo para invitados de la beta. Usa el mismo correo que indicaste en el formulario de inscripción.",
        wrongPassword: "La contraseña actual es incorrecta.",
        emailInUse: "Este correo ya lo usa otra cuenta de Calendia.",
    },
    recordIssue: {
        invalid: "Revisa los datos de la solicitud y el período.",
        empty: "No se encontró ningún registro finalizado ni documento para emitir.",
    },
    rateLimit: {
        feedback: "Ya enviaste muchos comentarios hoy. Inténtalo de nuevo mañana.",
        recordIssue: "Demasiadas emisiones seguidas. Inténtalo de nuevo en 1 hora.",
        signIn: "Demasiados intentos de inicio de sesión. Inténtalo de nuevo en 15 minutos.",
        passwordReset: "Demasiadas solicitudes de recuperación de contraseña. Inténtalo de nuevo en 1 hora.",
        changePassword: "Demasiados intentos de cambio de contraseña. Inténtalo de nuevo en 15 minutos.",
        changeEmail: "Demasiadas solicitudes de cambio de correo. Inténtalo de nuevo en 1 hora.",
        export: "Demasiadas exportaciones seguidas. Inténtalo de nuevo en 1 hora.",
        default: "Demasiadas solicitudes. Inténtalo de nuevo en unos instantes.",
    },
    form: {
        copyTitle: "{{title}} (copia)",
        archived: "Este formulario está archivado. Desarchívalo para enviarlo.",
        alreadyAnswered: "Este formulario ya fue respondido.",
    },
    notFound: {
        form: "Formulario no encontrado.",
        formRequest: "Envío no encontrado.",
        patient: "Paciente no encontrado.",
        appointment: "Cita no encontrada.",
        series: "Serie no encontrada.",
        room: "Consultorio no encontrado.",
        clinic: "Clínica no encontrada.",
        clinicOrPermission: "Clínica no encontrada o sin permiso.",
        invite: "Invitación no encontrada.",
        file: "Archivo no encontrado.",
        document: "Documento no encontrado.",
        record: "Registro no encontrado",
        payment: "Pago no encontrado.",
        openCharge: "Cobro pendiente no encontrado.",
    },
    validation: {
        time: "Usa el formato HH:MM",
        timeShort: "Usa HH:MM",
        shiftEnd: "El fin del turno debe ser posterior al inicio",
        email: "Correo no válido",
        cpf: "CPF no válido",
        date: "Fecha no válida",
        state: "Código de estado no válido",
        httpUrl: "Solo se aceptan URL http(s).",
        pdfOnly: "Solo se aceptan archivos PDF.",
        fileTooLarge: "El archivo debe tener como máximo 10MB.",
    },
    appointment: {
        missedCannotMove: "Una falta no puede cambiar de día ni de horario. Crea una nueva cita.",
        endAfterStart: "El fin de la sesión debe ser posterior al inicio.",
        timeRange: "{{start}} a {{end}}",
        roomConflict: "de {{start}} a {{end}} ({{who}})",
        ownSession: "tu sesión",
        roomBusy: "El consultorio ya está ocupado {{conflicts}}. Elige otro consultorio u otro horario.",
        sessionConflict: "ya hay una sesión de {{ranges}}",
        outsideSchedule: "el horario está fuera de tu jornada",
        confirmOne: "Confirma la cita: {{first}}.",
        confirmTwo: "Confirma la cita: {{first}} y {{second}}.",
        moreDates: "{{dates}} y {{more}} más",
        roomBusyDates_one: "El consultorio ya está ocupado en {{count}} fecha ({{dates}}). Elige otro consultorio, otro horario u omite esa fecha.",
        roomBusyDates_other: "El consultorio ya está ocupado en {{count}} fechas ({{dates}}). Elige otro consultorio, otro horario u omite esas fechas.",
        confirmDates: "Confirma la cita: {{busy}} de {{total}} fechas coinciden con otros horarios o quedan fuera de tu jornada ({{dates}}).",
        repeatRequired: "Indica el número de semanas o la fecha final.",
        extendWeeks: "Indica cuántas semanas se agregan a la serie.",
        seriesRange: "La fecha final debe ser posterior a la primera sesión y como máximo {{max}} semanas después.",
        noDatesLeft: "No quedan fechas para agendar.",
    },
    google: {
        linkExpired: "Enlace de conexión no válido o vencido. Haz clic en conectar de nuevo.",
        notConnected: "Google Calendar no está conectado. Conéctalo de nuevo para sincronizar.",
        readFailed: "No se pudo leer Google Calendar. Inténtalo de nuevo en unos instantes.",
        connectFailed: "Error al conectar con Google Calendar. Inténtalo de nuevo.",
        untitled: "Sin título",
    },
    billing: {
        selectCharge: "Selecciona al menos un cobro.",
        chargeNotOpen: "Alguno de los cobros seleccionados ya no está pendiente. Actualiza la pantalla e inténtalo de nuevo.",
        priceRequired: "Indica el valor de la sesión de este paciente para cobrar.",
        linkedToPayment: "Este ingreso proviene de un pago de sesiones. Para corregirlo, deshaz el pago en la pestaña Finanzas del paciente.",
    },
    clinic: {
        ownerCannotLeave: "El dueño no puede salir de su propia clínica. Elimina la clínica si corresponde.",
        ownerCannotRemoveSelf: "El dueño no puede quitarse de su propia clínica.",
    },
    record: {
        finalizedUpdate: "Los registros finalizados no se pueden modificar.",
        finalizedDelete: "Los registros finalizados no se pueden eliminar.",
        emptyFinalize: "Escribe el texto o adjunta un PDF antes de firmar.",
        fileDeleteFailed: "No se pudo borrar el PDF en este momento, así que no se cambió nada. Inténtalo de nuevo.",
        unreadable: "No se pudo leer este registro. Para no perder el contenido, no se puede editar ni firmar. Contacta con soporte.",
    },
    email: {
        greeting: "¡Hola!",
        changeVerification: {
            subject: "Confirma tu nuevo correo — Calendia",
            title: "Confirma tu nuevo correo",
            openLink: "Para confirmarlo, abre el siguiente enlace:",
            button: "Confirmar nuevo correo",
            expires: "El cambio solo se aplica después de la confirmación. El enlace vence en 1 hora.",
            ignore: "Si no pediste este cambio, ignora este correo.",
        },
        changeRequested: "Se solicitó cambiar el correo de acceso de tu cuenta de {{brand}} a {{email}}.",
        changeNotice: {
            subject: "Solicitud de cambio del correo de tu cuenta — Calendia",
            title: "Solicitud de cambio de correo",
            pending: "El cambio solo se aplica cuando alguien lo confirme con el enlace enviado a la nueva dirección.",
            wasYou: "Si fuiste tú, no tienes que hacer nada.",
            notYou: "Si no fuiste tú, cambia tu contraseña en Perfil, en Seguridad, y escribe a {{contact}}.",
        },
        passwordReset: {
            subject: "Restablecer contraseña — Calendia",
            title: "Restablecer contraseña",
            text: `Haz clic en el siguiente enlace para restablecer tu contraseña:

{{url}}

Si no lo solicitaste, ignora este correo. El enlace vence en 1 hora.`,
            intro: "Recibimos una solicitud para restablecer la contraseña de tu cuenta de {{brand}}.",
            button: "Restablecer contraseña",
            ignore: "Si no solicitaste restablecer la contraseña, ignora este correo. Tu acceso sigue protegido.",
            expires: "El enlace vence en 1 hora.",
        },
    },
    export: {
        document: 'Documento "{{title}}" ({{day}})',
        record: 'Historia clínica "{{title}}" ({{day}})',
        readme: `Exportación de tus datos en Calendia
Generada el {{exportedAt}} (UTC).

dados.json
  Todos los datos de la cuenta en JSON: perfil, pacientes, historias clínicas,
  documentos, citas, movimientos financieros, cobros, pagos, formularios y respuestas.
  Los campos "arquivo" apuntan al PDF correspondiente dentro de este .zip.

arquivos/pacientes/<paciente>/prontuario/
  PDF adjuntos a la historia clínica de cada paciente.
arquivos/pacientes/<paciente>/documentos/
  PDF de los documentos vinculados a cada paciente.
arquivos/documentos-gerais/
  PDF de los documentos sin paciente (plantillas, por ejemplo).

Este archivo contiene datos de salud de tus pacientes. Guárdalo en un lugar seguro
y elimina las copias que ya no necesites.`,
        missing: `Archivos que no se pudieron incluir (no se encontraron en el almacenamiento):
{{items}}
Si los necesitas, escribe a contato@calendia.app.br.`,
    },
};

export default es;
