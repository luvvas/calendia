import { Section, TranslationNotice } from "./legal-layout";

export default function TermsOfUseSpanish() {
    return (
        <>
            <TranslationNotice>
                Esta es una traducción para facilitar la lectura. En caso de divergencia, prevalece
                la versión en portugués.
            </TranslationNotice>
            <p className="text-sm text-muted-foreground leading-relaxed">
                Al crear una cuenta o utilizar <strong className="text-foreground">Calendia</strong>
                , aceptas estos Términos de Uso. Léelos con atención. Si no estás de acuerdo, no
                utilices la plataforma. Te recomendamos guardar o imprimir una copia de este
                documento.
            </p>

            <Section title="1. Descripción del servicio">
                <p>
                    Calendia es una plataforma de gestión clínica dirigida a psicólogos brasileños,
                    que ofrece los siguientes módulos:
                </p>
                <ul className="list-disc list-inside space-y-1 pl-2">
                    <li>Agenda de consultas;</li>
                    <li>Gestión de pacientes;</li>
                    <li>Historia clínica electrónica y registros clínicos;</li>
                    <li>Gestión de documentos y archivos;</li>
                    <li>Control financiero;</li>
                    <li>Videollamada para atención en línea;</li>
                    <li>Sincronización con Google Calendar (opcional).</li>
                </ul>
                <p>
                    En ningún caso Calendia presta servicios psicológicos, de laboratorio, de
                    consejería, de salud o relacionados. La plataforma no determina diagnósticos,
                    tratamientos ni procedimientos clínicos — solo permite que el profesional los
                    registre y controle.
                </p>
                <p>
                    Calendia no se responsabiliza por decisiones clínicas, conductas profesionales
                    ni por ninguna práctica del psicólogo que utiliza la plataforma. La actuación
                    clínica es totalmente independiente de la plataforma y es responsabilidad
                    exclusiva del profesional.
                </p>
            </Section>

            <Section title="2. Elegibilidad">
                <p>Para utilizar Calendia debes:</p>
                <ul className="list-disc list-inside space-y-1 pl-2">
                    <li>Ser mayor de 18 años.</li>
                    <li>
                        Ser profesional de la psicología con registro activo en el Conselho Federal
                        de Psicologia (CFP, el Consejo Federal de Psicología de Brasil) o en un
                        consejo regional (CRP).
                    </li>
                    <li>Proporcionar información verdadera y mantenerla actualizada.</li>
                </ul>
                <p>
                    Podemos rechazar, suspender o cancelar la cuenta de un usuario si sospechamos de
                    fraude, información falsa o incumplimiento de estos Términos.
                </p>
            </Section>

            <Section title="3. Creación y seguridad de la cuenta">
                <p>
                    Eres responsable de mantener la confidencialidad de tu contraseña y de todas las
                    actividades realizadas con tu cuenta. En caso de uso no autorizado, notifícanos
                    de inmediato en{" "}
                    <a
                        href="mailto:contato@calendia.app.br"
                        className="text-primary underline underline-offset-4"
                    >
                        contato@calendia.app.br
                    </a>
                    .
                </p>
                <p>
                    Al crear tu cuenta, registramos la fecha, la hora y la versión de los documentos
                    legales aceptados (<em>consentedAt</em> y <em>consentVersion</em>) como
                    evidencia auditable del consentimiento, según lo exige la LGPD (Lei Geral de
                    Proteção de Dados, Ley n.º 13.709/2018, la ley general de protección de datos de
                    Brasil).
                </p>
            </Section>

            <Section title="4. Uso aceptable">
                <p>Aceptas utilizar Calendia solo para fines lícitos y éticos. Está prohibido:</p>
                <ul className="list-disc list-inside space-y-1 pl-2">
                    <li>Ingresar datos falsos o de pacientes sin una relación clínica legítima.</li>
                    <li>
                        Utilizar la plataforma para fines no relacionados con la práctica clínica en
                        psicología.
                    </li>
                    <li>
                        Intentar acceder a cuentas de otros psicólogos o a datos que no te
                        pertenecen.
                    </li>
                    <li>
                        Realizar ingeniería inversa, scraping, ataques a la infraestructura o
                        intentos de intrusión.
                    </li>
                    <li>Compartir credenciales de acceso con terceros no autorizados.</li>
                    <li>
                        Responsabilizar a Calendia por conductas de otros usuarios registrados en la
                        plataforma.
                    </li>
                </ul>
                <p>
                    Ante cualquier señal de incumplimiento de conducta, el usuario podrá ser
                    bloqueado o su cuenta podrá ser cerrada, sin necesidad de aviso previo.
                </p>
            </Section>

            <Section title="5. Datos de pacientes — responsable y encargado del tratamiento">
                <p>
                    El psicólogo es el{" "}
                    <strong className="text-foreground">responsable del tratamiento</strong> de los
                    datos personales y clínicos de sus pacientes ingresados en la plataforma, según
                    lo define la LGPD. Calendia actúa como{" "}
                    <strong className="text-foreground">encargada del tratamiento</strong> de esos
                    datos, y los procesa exclusivamente conforme a las instrucciones del psicólogo y
                    a las finalidades de la plataforma.
                </p>
                <p>El psicólogo es enteramente responsable de:</p>
                <ul className="list-disc list-inside space-y-1 pl-2">
                    <li>
                        Obtener el consentimiento adecuado de los pacientes para la recopilación y
                        el tratamiento de datos, según lo exigen la LGPD y el Código de Ética
                        Profissional do Psicólogo (el código de ética profesional de la psicología).
                    </li>
                    <li>
                        Garantizar que el uso de la plataforma cumpla con las normas del CFP y demás
                        regulaciones aplicables al ejercicio profesional.
                    </li>
                    <li>
                        Mantener la confidencialidad y el secreto profesional respecto de la
                        información clínica registrada.
                    </li>
                    <li>
                        Tener presente que la conservación de los datos de los pacientes es una
                        obligación del profesional impuesta por el consejo profesional (Resolução
                        CFP nº 001/2009, resolución del CFP sobre el registro documental de los
                        servicios psicológicos — conservación mínima de 5 años para las historias
                        clínicas). Calendia proporciona el almacenamiento como herramienta, pero la
                        responsabilidad legal por la conservación es del psicólogo.
                    </li>
                </ul>
                <p>
                    Calendia no accede al contenido clínico de los pacientes, ni lo lee ni lo
                    procesa. Todos los datos sensibles se almacenan con cifrado AES-256-GCM en
                    reposo, accesibles solo por el psicólogo autenticado.
                </p>
            </Section>

            <Section title="6. Integración con Google Calendar">
                <p>
                    La integración con Google Calendar es opcional. Al conectar tu cuenta de Google,
                    autorizas a Calendia a leer, crear y actualizar eventos de calendario vinculados
                    a tus consultas. Calendia no accede a otros eventos o datos de Google fuera del
                    alcance autorizado, ni los modifica o elimina.
                </p>
                <p>
                    El uso de las API de Google cumple con la{" "}
                    <a
                        href="https://developers.google.com/terms/api-services-user-data-policy"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-primary underline underline-offset-4"
                    >
                        Política de datos del usuario de los servicios de las API de Google
                    </a>
                    , incluidos los requisitos de uso limitado. Los datos de Google no se comparten
                    con terceros distintos de los declarados en la Política de Privacidad.
                </p>
                <p>
                    Puedes revocar el acceso en cualquier momento en{" "}
                    <a
                        href="https://myaccount.google.com/permissions"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-primary underline underline-offset-4"
                    >
                        myaccount.google.com/permissions
                    </a>
                    .
                </p>
            </Section>

            <Section title="7. Disponibilidad y cambios del servicio">
                <p>
                    Hacemos esfuerzos razonables para mantener el servicio disponible, pero no
                    garantizamos una disponibilidad ininterrumpida. Podemos modificar, suspender o
                    descontinuar funcionalidades con un aviso previo razonable, salvo en casos de
                    urgencia técnica o legal.
                </p>
                <p>
                    Calendia se reserva el derecho de modificar unilateralmente la plataforma, su
                    configuración, presentación o funcionalidades. La continuidad del uso tras la
                    publicación de los cambios confirma la aceptación de las nuevas condiciones.
                </p>
                <p>
                    Si Calendia deja de funcionar, avisaremos con al menos{" "}
                    <strong className="text-foreground">90 días de anticipación</strong>, por correo
                    y en la plataforma, salvo que una orden judicial u obligación legal exija un
                    plazo menor. En ese período el servicio sigue funcionando y la exportación
                    completa de los datos está disponible, para que guardes tus registros, incluidas
                    las historias clínicas, cuya conservación es deber del psicólogo. Los detalles
                    sobre la eliminación de los datos están en la Política de Privacidad, sección 9.
                </p>
            </Section>

            <Section title="8. Propiedad intelectual">
                <p>
                    Todo el código fuente, el diseño, las marcas y el contenido de Calendia son
                    propiedad de sus desarrolladores. El uso de la plataforma no transfiere ningún
                    derecho de propiedad intelectual al usuario.
                </p>
                <p>
                    Los datos que ingresas (perfil, pacientes, documentos) siguen siendo de tu
                    propiedad. Te concedemos una licencia limitada, no exclusiva e intransferible
                    para acceder a ellos por medio de la plataforma.
                </p>
                <p>
                    Están prohibidos: la ingeniería inversa, la copia, el plagio, la modificación o
                    la redistribución de cualquier contenido de la plataforma, bajo pena de
                    responsabilidad civil y penal.
                </p>
            </Section>

            <Section title="9. Exención y limitación de responsabilidad">
                <p>Calendia no se responsabiliza por:</p>
                <ul className="list-disc list-inside space-y-1 pl-2">
                    <li>Conductas, diagnósticos o cualquier práctica clínica del psicólogo.</li>
                    <li>Uso inadecuado de la plataforma por parte del psicólogo.</li>
                    <li>Ingreso de información falsa por parte de los usuarios.</li>
                    <li>Pérdida de datos causada por fuerza mayor o falla de terceros.</li>
                    <li>
                        Daños derivados del mal uso o del uso en incumplimiento de estos Términos.
                    </li>
                    <li>
                        Violaciones de confidencialidad derivadas del uso compartido indebido de
                        credenciales por parte del usuario.
                    </li>
                    <li>
                        Eventual indisponibilidad de la plataforma no causada directamente por
                        Calendia.
                    </li>
                </ul>
                <p>
                    Calendia se ofrece "en el estado en que se encuentra". Nuestra responsabilidad
                    total, en cualquier caso, se limita al valor pagado por el servicio en los
                    últimos 12 meses (o cero, si el servicio es gratuito).
                </p>
            </Section>

            <Section title="10. Terminación">
                <p>
                    Puedes cerrar tu cuenta en cualquier momento en{" "}
                    <strong className="text-foreground">Perfil → Zona de peligro</strong>. Podemos
                    suspender o cerrar tu cuenta en caso de incumplimiento de estos Términos, con o
                    sin aviso previo según la gravedad.
                </p>
                <p>
                    Tras el cierre de la cuenta, los datos se eliminan conforme a la Política de
                    Privacidad, salvo las obligaciones legales de conservación (historias clínicas
                    finalizadas — 5 años; logs de acceso — 6 meses).
                </p>
            </Section>

            <Section title="11. Cambios en estos Términos">
                <p>
                    Podemos agregar o modificar cláusulas unilateralmente. La versión actualizada
                    será válida a partir de su publicación. Si el cambio exige el consentimiento del
                    usuario, presentaremos la opción de aceptarlo o rechazarlo antes de aplicarlo.
                </p>
            </Section>

            <Section title="12. Ley aplicable y jurisdicción">
                <p>
                    Estos Términos se rigen por las leyes de la República Federativa de Brasil. Se
                    elige el foro de la comarca (distrito judicial) de Curitiba — PR para resolver
                    cualquier controversia, salvo disposición legal en contrario.
                </p>
            </Section>

            <Section title="13. Contacto">
                <p>
                    Dudas sobre estos Términos:{" "}
                    <a
                        href="mailto:contato@calendia.app.br"
                        className="text-primary underline underline-offset-4"
                    >
                        contato@calendia.app.br
                    </a>
                    .
                </p>
                <p>
                    Para asuntos de privacidad y protección de datos:{" "}
                    <a
                        href="mailto:privacidade@calendia.app.br"
                        className="text-primary underline underline-offset-4"
                    >
                        privacidade@calendia.app.br
                    </a>
                    .
                </p>
            </Section>
        </>
    );
}
