import type { Catalog, Resources } from "../../types";

const landing: Catalog<Resources["landing"]> = {
    tabs: {
        home: "Inicio",
        features: "Funciones",
        about: "Acerca de",
    },
    header: {
        signIn: "Iniciar sesión",
        haveInvitation: "Tengo invitación",
    },
    footer: {
        tagline: "Gestión clínica para psicólogas en Brasil.",
        privacy: "Privacidad",
        terms: "Términos",
    },
    hero: {
        badge: "Beta cerrada · gratuita en esta fase",
        title: "Gestiona tu consulta, con <highlight>tu propia identidad</highlight>",
        description:
            "Agenda, historias clínicas, finanzas y documentos en un solo lugar. Simple, segura y hecha para psicólogas.",
        joinBeta: "Quiero participar en la beta",
        haveAccount: "Ya tengo una cuenta",
        carousel: {
            role: "carrusel",
            label: "Funciones de Calendia",
        },
        schedule: {
            title: "Sesiones de hoy",
            date: "Martes, 15 de diciembre",
            action: "Nueva sesión",
            individual: "Sesión individual",
            couple: "Terapia de pareja",
            assessment: "Evaluación psicológica",
            chipTitle: "Recordatorio enviado",
            chipDetail: "Sesión de mañana",
        },
        record: {
            title: "Registro de sesión",
            subtitle: "Ana Beatriz · sesión 12",
            action: "Finalizar",
            complaint: "Motivo de consulta",
            progress: "Evolución",
            anxiety: "Ansiedad",
            sleep: "Sueño",
            chipTitle: "Historia clínica guardada",
            chipDetail: "Cifrada",
        },
        finance: {
            title: "Ingresos del mes",
            month: "Diciembre de 2026",
            action: "Registrar",
            comparison: "+12% respecto a noviembre",
            months: {
                jul: "jul",
                aug: "ago",
                sep: "sep",
                oct: "oct",
                nov: "nov",
                dec: "dic",
            },
            chipTitle: "Pago recibido",
            chipDetail: "R$ 219,00 por Pix",
        },
        call: {
            title: "Consulta en línea",
            action: "Entrar",
            you: "Tú",
            chipTitle: "Enlace enviado",
            chipDetail: "Sin instalar nada",
        },
    },
    modules: {
        title: "Módulos integrados",
        subtitle: "Cada función está pensada para la rutina clínica real.",
        items: {
            appointments: {
                title: "Agenda",
                description:
                    "Calendario con vista diaria, semanal y mensual. Trae los eventos de Google Calendar y revísalos antes de importarlos.",
            },
            patients: {
                title: "Pacientes",
                description:
                    "Ficha completa de cada paciente, historial clínico, línea de tiempo de registros y acceso rápido a la información.",
            },
            records: {
                title: "Historia clínica",
                description:
                    "Registros clínicos en estado de borrador o finalizado, PDF adjuntos e historial organizado por sesión.",
            },
            financial: {
                title: "Finanzas",
                description: "Control del flujo de caja, movimientos de ingresos y gastos, gráficos e importación por CSV.",
            },
            documents: {
                title: "Documentos",
                description:
                    "Biblioteca de documentos y plantillas en PDF que puedes subir, ver, descargar y cuyos datos puedes editar.",
            },
            clinics: {
                title: "Clínicas",
                description: "Gestiona tus vínculos con clínicas compartidas y consulta las citas de los demás profesionales.",
            },
        },
    },
    security: {
        title: "Seguridad de los datos",
        subtitle:
            "Los datos clínicos son sensibles. Cada capa de Calendia fue pensada para mantener protegida tu información y la de tus pacientes.",
        items: {
            encryption: {
                title: "Datos de los pacientes cifrados",
                description:
                    "El nombre, el CPF, las historias clínicas, los documentos y los datos financieros de tus pacientes se cifran antes de guardarse. Solo tú, con tu sesión iniciada en la plataforma, puedes verlos.",
            },
            isolation: {
                title: "Cada profesional ve solo lo suyo",
                description:
                    "Tus pacientes, historias clínicas y registros financieros están completamente aislados de los demás usuarios de la plataforma. Ningún otro profesional tiene acceso a tus datos.",
            },
            backup: {
                title: "Copia de seguridad diaria automática",
                description:
                    "Tus datos se copian automáticamente todos los días. Si lo necesitas, puedes descargar una copia completa en cualquier momento en Perfil → Exportar mis datos.",
            },
            files: {
                title: "Archivos siempre privados",
                description:
                    "Los documentos y PDF clínicos se guardan en un almacenamiento seguro y solo se abren con enlaces temporales generados en el momento del acceso — nunca quedan expuestos públicamente.",
            },
        },
    },
    norms: {
        title: "Leyes y normas que guían el sistema",
        footnote:
            "Todo por escrito en la <privacy>política de privacidad</privacy> y en los <terms>términos de uso</terms>.",
        items: {
            lgpd: {
                title: "LGPD",
                description:
                    "Ley brasileña de protección de datos (Ley n.º 13.709/2018). Los datos de salud son sensibles; puedes acceder a los tuyos, copiarlos y borrarlos.",
            },
            marcoCivil: {
                title: "Marco Civil da Internet",
                description:
                    "Ley brasileña de internet (Ley n.º 12.965/2014). Privacidad de las comunicaciones y protección de los datos de quienes usan internet.",
            },
            ethics: {
                title: "Código de Ética del Psicólogo",
                description:
                    "Resolución CFP n.º 010/2005. El secreto profesional también se aplica a lo que se guarda en el sistema.",
            },
            records: {
                title: "Resolución CFP n.º 001/2009",
                description: "Registro documental obligatorio (historia clínica), con conservación mínima de 5 años.",
            },
        },
    },
    faq: {
        title: "Preguntas frecuentes",
        subtitle: "Dudas comunes antes de crear una cuenta.",
        items: {
            free: {
                question: "¿Calendia es gratuita?",
                answer: "Durante la beta, sí: no se cobra por registrarse ni por usar los módulos. Después de la beta, Calendia tendrá un precio accesible, pensado para cubrir los costos de mantener el sistema en funcionamiento. El precio y la fecha se acuerdan con quienes participan en la beta y se avisan con anticipación.",
            },
            install: {
                question: "¿Tengo que instalar algún programa?",
                answer: "No. Calendia funciona por completo en el navegador — Chrome, Firefox, Edge o Safari actualizado. Si lo prefieres, puedes instalar Calendia como aplicación en tu computadora desde el menú de Chrome, Edge o Safari.",
            },
            visibility: {
                question: "¿Otros psicólogos pueden ver mis datos?",
                answer: "No. Cada profesional ve únicamente sus propios pacientes, historias clínicas, movimientos y documentos.",
            },
            clinic: {
                question: "¿Puedo usarla con mi clínica?",
                answer: "Sí. El módulo de Clínicas permite vincular profesionales a una clínica por correo. Una vez vinculada tu cuenta, puedes ver las citas de los demás miembros en ese espacio.",
            },
            importFinances: {
                question: "¿Cómo importo los datos financieros que ya tengo?",
                answer: "El módulo de Finanzas acepta la importación de datos financieros. Solo tienes que exportarlos de tu sistema actual en formato .csv e importarlos en la pantalla de movimientos.",
            },
            googleCalendar: {
                question: "¿Se integra con Google Calendar?",
                answer: "Sí, para traer eventos de Google a Calendia. En el módulo de Agenda conectas tu cuenta de Google y revisas los eventos antes de importarlos. Calendia solo lee tu Google Calendar: las citas creadas aquí no se envían allá.",
            },
        },
    },
    tour: {
        title: "Mira el sistema en acción",
        subtitle: "Recorre los módulos y conoce la interfaz de Calendia.",
        goToSlide: "Ir a la diapositiva {{number}}",
        enlarge: "Ampliar la pantalla del módulo {{module}}",
        screenshot: "Pantalla del módulo {{module}}",
        enlargedScreenshot: "Pantalla del módulo {{module}} ampliada",
        enlarged: "Pantalla ampliada",
        reminderAddress: "Correo que recibe el paciente",
        slides: {
            appointments: {
                title: "Agenda",
                subtitle: "Tu semana organizada en pocos clics",
                description:
                    "Crea la serie semanal de una sola vez, arrastra la sesión para reprogramarla y mira los horarios libres del día. Si hay un conflicto, Calendia te avisa antes de guardar.",
            },
            reminder: {
                title: "Recordatorio por correo",
                subtitle: "Menos ausencias, sin que tengas que acordarte",
                description:
                    "El paciente recibe un correo antes de la sesión, con la fecha, la hora y el enlace de la consulta en línea. Tú eliges con cuánta anticipación.",
            },
            onlineSession: {
                title: "Consulta en línea",
                subtitle: "Videollamada pensada para la sesión",
                description:
                    "El paciente entra con un enlace, sin instalar nada. Durante la sesión, usa el chat, dibuja en la pizarra y comparte la pantalla. Los mensajes del chat no se guardan.",
            },
            patients: {
                title: "Pacientes",
                subtitle: "Ficha e historial completos",
                description:
                    "Gestiona a todos tus pacientes en un solo lugar. Accede rápidamente a los datos de contacto, el historial de atenciones y la línea de tiempo clínica.",
            },
            records: {
                title: "Historia clínica",
                subtitle: "Registros clínicos organizados por sesión",
                description:
                    "Escribe registros en estado de borrador o finalizado. Adjunta PDF, organiza por fecha y mantén el historial clínico seguro y accesible.",
            },
            charges: {
                title: "Cobros",
                subtitle: "Sabe quién pagó y quién falta por pagar",
                description:
                    "La sesión completada se convierte en un cobro por el valor acordado con el paciente. Registra el pago, abre el cobro en WhatsApp con el código Pix para copiar y pegar, e imprime el recibo.",
            },
            financial: {
                title: "Finanzas",
                subtitle: "Ingresos y gastos de tu consulta",
                description:
                    "Sigue tus ingresos y gastos, mira gráficos de flujo de caja e importa movimientos por CSV para mantener tus finanzas organizadas.",
            },
            clinics: {
                title: "Clínicas",
                subtitle: "Consultorios compartidos sin choques de horario",
                description:
                    "Registra los consultorios de la clínica e invita a tus colegas. Un mismo consultorio no se reserva dos veces a la misma hora, y nadie ve los datos de los pacientes de las demás.",
            },
            documents: {
                title: "Documentos",
                subtitle: "Biblioteca de plantillas y archivos PDF",
                description:
                    "Guarda contratos, plantillas de anamnesis y otros documentos PDF. Míralos, descárgalos y edita sus datos directamente en la plataforma.",
            },
            home: {
                title: "Inicio",
                subtitle: "El día de tu consulta en una pantalla",
                description:
                    "Al entrar, ves las próximas sesiones, los pagos pendientes, los cumpleaños y los registros clínicos que aún faltan por finalizar.",
            },
        },
    },
    extras: {
        title: "Y hay más",
        items: {
            googleCalendar: {
                title: "Eventos de Google Calendar",
                description:
                    "Conecta tu cuenta y revisa los eventos antes de importarlos. Calendia solo lee tu Google Calendar, nunca lo modifica.",
            },
            spreadsheet: {
                title: "Finanzas en Excel",
                description:
                    "Exporta los movimientos del mes en CSV, con los totales listos para abrir en Excel o LibreOffice.",
            },
            ownership: {
                title: "Tus datos son tuyos",
                description:
                    "Descarga todo en un archivo .zip cuando quieras, con los PDF de documentos e historias clínicas.",
            },
        },
    },
    about: {
        title: "Acerca de <highlight>Calendia</highlight>",
        intro: "<strong>Calendia</strong> es un sistema de gestión para la consulta de psicología: agenda, pacientes, historia clínica, finanzas, documentos, clínicas y videollamada, todo en el navegador. Está en beta cerrada y es gratuita en esta fase; después tendrá un precio accesible, pensado para cubrir los costos y no para generar ganancias.",
        origin: "Nació de dos factores: la necesidad real de psicólogas y psicólogos de Brasil de tener una herramienta práctica para la rutina de la consulta, y las ganas de construir algo con impacto en la comunidad, resolviendo un problema genuino en lugar de hacer un proyecto de portafolio. Hoy, la agenda en el celular, la historia clínica en el cuaderno, las finanzas en la hoja de cálculo y la conversación en WhatsApp están cada una en un lugar diferente. La propuesta es reunir todo eso.",
        nameOrigin: "caléndula + calendario",
        nameMeaning: "La flor que evoca el cuidado, y la agenda que organiza la rutina de la consulta.",
        team: {
            title: "Quién está detrás",
            photo: "Foto de {{name}}",
            role: "Desarrollador de Calendia",
            degree: "Título universitario en Análisis y Desarrollo de Sistemas · UFPR",
            postgraduate: "Especialización en Inteligencia Artificial Aplicada · UFPR",
        },
        cycle: {
            title: "Cómo evoluciona el proyecto",
            subtitle:
                "El objetivo es construir el sistema escuchando a quienes atienden. Para eso, un ciclo se repite cada semana.",
            items: {
                conversations: {
                    title: "Conversaciones semanales",
                    description:
                        "Cada semana, una conversación con psicólogas y psicólogos que todavía no usan Calendia, para entender rutinas y dificultades diferentes.",
                },
                priorities: {
                    title: "Prioridades en el grupo de la beta",
                    description: "Quienes participan en la beta ayudan a decidir qué va primero.",
                },
                building: {
                    title: "Construcción",
                    description: "Lo acordado se desarrolla y se publica, con un aviso de lo que cambió.",
                },
                feedback: {
                    title: "Uso y comentarios",
                    description:
                        "El grupo la usa en el día a día y cuenta qué funciona y qué no. Y el ciclo vuelve a empezar.",
                },
            },
        },
    },
    legal: {
        updatedAt: "Última actualización: {{date}}",
        backToHome: "← Volver al inicio",
        privacyPolicy: {
            title: "Política de Privacidad",
            date: "diciembre de 2026",
        },
        termsOfUse: {
            title: "Términos de Uso",
            date: "diciembre de 2026",
        },
    },
};

export default landing;
