import { Section, TranslationNotice } from "./legal-layout";

export default function PrivacyPolicySpanish() {
    return (
        <>
            <TranslationNotice>
                Esta es una traducción para facilitar la lectura. En caso de divergencia, prevalece
                la versión en portugués.
            </TranslationNotice>
            <p className="text-sm text-muted-foreground leading-relaxed">
                <strong className="text-foreground">Calendia</strong> ("nosotros", "nuestro") es una
                plataforma de gestión clínica para psicólogos brasileños. Esta Política de
                Privacidad describe cómo recopilamos, usamos, almacenamos y protegemos tus datos
                personales, de conformidad con la{" "}
                <strong className="text-foreground">
                    Lei Geral de Proteção de Dados (Ley n.º 13.709/2018 — LGPD)
                </strong>
                , la ley general de protección de datos de Brasil, y el{" "}
                <strong className="text-foreground">
                    Marco Civil da Internet (Ley n.º 12.965/2014)
                </strong>
                , la ley que establece derechos y deberes para el uso de internet en Brasil.
            </p>

            <Section title="1. Quiénes somos">
                <p>
                    Calendia es operada por sus desarrolladores y se ofrece como servicio web y de
                    escritorio. Para cuestiones relacionadas con esta política o con el tratamiento
                    de tus datos, comunícate con nuestro Delegado de Protección de Datos (DPO) por
                    correo:{" "}
                    <a
                        href="mailto:privacidade@calendia.app.br"
                        className="text-primary underline underline-offset-4"
                    >
                        privacidade@calendia.app.br
                    </a>
                    .
                </p>
                <p>
                    En ningún caso Calendia presta servicios psicológicos, de consejería, de salud o
                    relacionados. La plataforma es exclusivamente una herramienta de gestión
                    administrativa y clínica para uso del profesional.
                </p>
            </Section>

            <Section title="2. Explicación de términos">
                <ul className="list-disc list-inside space-y-1 pl-2">
                    <li>
                        <strong className="text-foreground">Responsable del tratamiento:</strong>{" "}
                        persona o empresa que decide cómo se tratarán los datos personales. El
                        psicólogo es el responsable del tratamiento de los datos de sus pacientes;
                        Calendia es responsable del tratamiento de los datos de registro del
                        psicólogo.
                    </li>
                    <li>
                        <strong className="text-foreground">Encargado del tratamiento:</strong>{" "}
                        quien trata datos en nombre del responsable. Calendia actúa como encargada
                        del tratamiento de los datos clínicos de los pacientes ingresados por el
                        psicólogo.
                    </li>
                    <li>
                        <strong className="text-foreground">Titular:</strong> persona a quien
                        pertenecen los datos.
                    </li>
                    <li>
                        <strong className="text-foreground">Dato personal sensible:</strong>{" "}
                        información sobre salud, biometría, convicción religiosa, origen étnico,
                        etc., con protección reforzada por la LGPD.
                    </li>
                </ul>
            </Section>

            <Section title="3. Datos que recopilamos">
                <p>
                    Recopilamos solo los datos estrictamente necesarios para el funcionamiento de la
                    plataforma:
                </p>
                <ul className="list-disc list-inside space-y-1 pl-2">
                    <li>
                        <strong className="text-foreground">
                            Datos de registro del psicólogo:
                        </strong>{" "}
                        nombre completo, correo, contraseña (almacenada con hash seguro), CRP
                        (número de registro en el consejo regional de psicología), teléfono y
                        ciudad.
                    </li>
                    <li>
                        <strong className="text-foreground">Registro de consentimiento:</strong>{" "}
                        fecha y hora en que aceptaste los Términos de Uso y esta Política (
                        <em>consentedAt</em>), y la versión de los documentos vigente en ese momento
                        (<em>consentVersion</em>), almacenadas para fines de auditoría de la LGPD.
                    </li>
                    <li>
                        <strong className="text-foreground">Datos de pacientes:</strong> información
                        ingresada por el psicólogo (nombre, contacto, datos clínicos, historias
                        clínicas, documentos). Estos datos se tratan como datos personales sensibles
                        (salud) y son responsabilidad del psicólogo como responsable del tratamiento
                        independiente.
                    </li>
                    <li>
                        <strong className="text-foreground">Datos de uso técnico:</strong> registros
                        de sesión (token de autenticación, IP de origen y user-agent almacenados por
                        el sistema de autenticación para la seguridad de la sesión).
                    </li>
                    <li>
                        <strong className="text-foreground">Registros de acceso (logs):</strong> en
                        los términos del art. 15 de la Ley n.º 12.965/2014, almacenamos registros de
                        acceso (fecha, hora, IP, puerto de origen cuando está disponible y
                        user-agent de cada inicio de sesión, cierre de sesión y uso de la
                        plataforma; en intentos de inicio de sesión fallidos, también el correo
                        ingresado, nunca la contraseña) durante 6 (seis) meses, de forma
                        confidencial y en un entorno seguro. Estos registros no son visibles en la
                        plataforma y solo se entregan mediante orden judicial (art. 15, §3).
                    </li>
                    <li>
                        <strong className="text-foreground">Comentarios:</strong>{" "}
                        cuando usas &quot;Enviar comentarios&quot;, el mensaje, la pantalla en la que
                        estabas, tu nombre, tu correo y la captura que adjuntes. No incluyas datos
                        de pacientes en el mensaje ni en la imagen.
                    </li>
                    <li>
                        <strong className="text-foreground">Informes de error:</strong> logs de
                        fallas técnicas enviados a Sentry, configurado sin envío de datos personales
                        identificables (<code>sendDefaultPii: false</code>; encabezados sensibles
                        eliminados antes del envío).
                    </li>
                </ul>
                <p>
                    No recopilamos directamente datos de pago, documentos de identidad (CPF/RG del
                    psicólogo, los números brasileños de contribuyente y de documento de identidad)
                    ni datos biométricos del psicólogo. El CPF/RG de los pacientes, cuando lo
                    ingresa el psicólogo, se almacena cifrado.
                </p>
            </Section>

            <Section title="4. Finalidad y bases legales">
                <p>
                    Tratamos tus datos con las siguientes finalidades y bases legales (Art. 7,
                    LGPD):
                </p>
                <ul className="list-disc list-inside space-y-1 pl-2">
                    <li>
                        <strong className="text-foreground">
                            Ejecución del contrato (Art. 7, V):
                        </strong>{" "}
                        creación y mantenimiento de la cuenta, autenticación y puesta a disposición
                        de los módulos de la plataforma.
                    </li>
                    <li>
                        <strong className="text-foreground">Consentimiento (Art. 7, I):</strong>{" "}
                        registro de la fecha y la versión de aceptación de los documentos legales en
                        el momento del registro.
                    </li>
                    <li>
                        <strong className="text-foreground">
                            Cumplimiento de una obligación legal (Art. 7, II):
                        </strong>{" "}
                        conservación de logs de acceso durante 6 meses (art. 15, Ley n.º
                        12.965/2014) y cumplimiento de órdenes judiciales o de autoridades
                        competentes.
                    </li>
                    <li>
                        <strong className="text-foreground">Interés legítimo (Art. 7, IX):</strong>{" "}
                        monitoreo de errores técnicos (Sentry) para garantizar la estabilidad y la
                        seguridad del servicio.
                    </li>
                </ul>
            </Section>

            <Section title="5. Datos de pacientes — responsabilidad del psicólogo">
                <p>
                    El psicólogo es el{" "}
                    <strong className="text-foreground">responsable del tratamiento</strong> de los
                    datos personales y clínicos de sus pacientes, conforme a la LGPD. Calendia actúa
                    como <strong className="text-foreground">encargada del tratamiento</strong>, y
                    trata estos datos exclusivamente conforme a las instrucciones del psicólogo y a
                    las finalidades de la plataforma.
                </p>
                <p>
                    Todos los datos de pacientes (nombre, CPF, RG, teléfono, dirección, datos
                    financieros, historias clínicas y documentos) se almacenan con{" "}
                    <strong className="text-foreground">cifrado AES-256-GCM en reposo</strong>, de
                    modo que solo el psicólogo dueño de los datos puede verlos, autenticado en la
                    plataforma. Calendia no lee ni procesa el contenido clínico de los pacientes.
                </p>
                <p>
                    El psicólogo es enteramente responsable de obtener el consentimiento de sus
                    pacientes para la recopilación y el tratamiento de datos, conforme a la LGPD y
                    al Código de Ética Profissional do Psicólogo (el código de ética profesional de
                    la psicología) del CFP (Conselho Federal de Psicologia, el Consejo Federal de
                    Psicología de Brasil).
                </p>
            </Section>

            <Section title="6. Uso compartido de datos">
                <p>
                    Tus datos se comparten solo con los siguientes proveedores de servicios
                    esenciales:
                </p>
                <ul className="list-disc list-inside space-y-1 pl-2">
                    <li>
                        <strong className="text-foreground">Hostinger:</strong> servidor (VPS) donde
                        funcionan la aplicación y la base de datos, ubicado en São Paulo (Brasil).
                    </li>
                    <li>
                        <strong className="text-foreground">Cloudflare:</strong> almacenamiento de
                        los archivos enviados (PDF) y de las copias de seguridad de la base de datos
                        (R2), protección y acceso de red al servidor, retransmisión de las
                        videollamadas cuando la conexión directa no es posible (TURN) y recepción de
                        los correos de contacto. Cloudflare opera una infraestructura global, por lo
                        que puede haber transferencia internacional, con base en el art. 33, IX de
                        la LGPD (necesaria para la ejecución del servicio).
                    </li>
                    <li>
                        <strong className="text-foreground">Resend:</strong> envío de los correos
                        del sistema (restablecimiento de contraseña, cambio de correo y
                        recordatorios de sesión) y de los comentarios que envías a nuestro equipo,
                        con la captura de pantalla adjunta, a través de la región de São Paulo. La empresa es
                        de EE. UU., lo que puede implicar transferencia internacional (art. 33, IX
                        de la LGPD).
                    </li>
                    <li>
                        <strong className="text-foreground">Sentry:</strong> monitoreo de errores,
                        configurado sin envío de PII.
                    </li>
                    <li>
                        <strong className="text-foreground">Google (opcional):</strong> si el
                        psicólogo conecta su cuenta de Google para la sincronización con Google
                        Calendar, los datos de citas se comparten con Google según la sección 7 a
                        continuación.
                    </li>
                </ul>
                <p>
                    No vendemos, alquilamos ni compartimos tus datos con terceros para fines de
                    marketing o publicidad.
                </p>
            </Section>

            <Section title="7. Integración con Google Calendar">
                <p>
                    Calendia ofrece una integración opcional con Google Calendar. Al conectar tu
                    cuenta de Google, autorizas a Calendia a:
                </p>
                <ul className="list-disc list-inside space-y-1 pl-2">
                    <li>Leer tus eventos de calendario para la sincronización de citas.</li>
                    <li>
                        Crear y actualizar eventos en Google Calendar relativos a consultas
                        agendadas en la plataforma.
                    </li>
                </ul>
                <p>
                    <strong className="text-foreground">
                        El uso y la transferencia a cualquier otra aplicación de la información
                        recibida de las API de Google cumplen con la{" "}
                        <a
                            href="https://developers.google.com/terms/api-services-user-data-policy"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-primary underline underline-offset-4"
                        >
                            Política de datos del usuario de los servicios de las API de Google
                        </a>
                        , incluidos los requisitos de uso limitado.
                    </strong>
                </p>
                <ul className="list-disc list-inside space-y-1 pl-2">
                    <li>
                        Los datos obtenidos mediante la API de Google (tokens de acceso, información
                        de la agenda) no se comparten con terceros distintos de los declarados en
                        esta política.
                    </li>
                    <li>
                        Los tokens de autenticación de Google se almacenan con cifrado en reposo y
                        en tránsito (TLS/HTTPS).
                    </li>
                    <li>
                        Puedes revocar el acceso en cualquier momento en{" "}
                        <a
                            href="https://myaccount.google.com/permissions"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-primary underline underline-offset-4"
                        >
                            myaccount.google.com/permissions
                        </a>{" "}
                        o por correo al DPO. Tras la revocación, los tokens se eliminan en un plazo
                        de hasta 30 días.
                    </li>
                </ul>
            </Section>

            <Section title="8. Cookies y rastreo">
                <p>Utilizamos exclusivamente:</p>
                <ul className="list-disc list-inside space-y-1 pl-2">
                    <li>
                        <strong className="text-foreground">
                            Cookies de sesión (estrictamente necesarias):
                        </strong>{" "}
                        gestionadas por el sistema de autenticación para mantener activa tu sesión.
                        Sin estas cookies, el servicio no funciona. Caducan al cerrar la sesión o
                        después del plazo configurado.
                    </li>
                </ul>
                <p>
                    No utilizamos cookies de rastreo, publicidad o analítica de comportamiento, ni
                    Meta Pixel.
                </p>
            </Section>

            <Section title="9. Conservación de datos">
                <ul className="list-disc list-inside space-y-1 pl-2">
                    <li>Los datos de la cuenta se conservan mientras la cuenta esté activa.</li>
                    <li>
                        Tras la eliminación de la cuenta, todos los datos personales, incluidos los
                        archivos enviados, se eliminan de los sistemas de producción en un plazo de
                        hasta <strong className="text-foreground">30 días</strong> y de las copias
                        de seguridad en hasta <strong className="text-foreground">90 días</strong>,
                        cuando estas caducan. Quedan exceptuadas las conservaciones por obligación
                        legal descritas a continuación.
                    </li>
                    <li>
                        Las historias clínicas <em>finalizadas</em> están sujetas a la obligación
                        legal de conservación mínima de 5 años impuesta por la Resolução CFP nº
                        001/2009 (resolución del CFP sobre el registro documental de los servicios
                        psicológicos). Esta conservación tiene como base legal el cumplimiento de
                        una obligación legal (LGPD Art. 7, II) y es una excepción legítima al
                        derecho al olvido.
                    </li>
                    <li>
                        Los registros de acceso (logs) se conservan durante 6 meses, conforme al
                        art. 15 de la Ley n.º 12.965/2014,{" "}
                        <strong className="text-foreground">
                            incluso después de la eliminación de la cuenta
                        </strong>
                        , en cumplimiento de una obligación legal (LGPD Art. 7, II, y Art. 16, I).
                        Al final de ese plazo, se borran automáticamente.
                    </li>
                    <li>
                        Sentry puede conservar logs de error anonimizados durante un máximo de 90
                        días.
                    </li>
                </ul>
                <p className="mt-4 font-medium text-foreground">Si Calendia deja de funcionar</p>
                <ul className="list-disc list-inside space-y-1 pl-2">
                    <li>
                        Avisaremos con al menos{" "}
                        <strong className="text-foreground">90 días de anticipación</strong>, por
                        correo (a la dirección de acceso de cada cuenta) y en la propia plataforma,
                        salvo que una orden judicial u obligación legal exija un plazo menor.
                    </li>
                    <li>
                        Durante ese plazo, la plataforma sigue funcionando y la exportación completa
                        está disponible en{" "}
                        <strong className="text-foreground">
                            Perfil → Seguridad → Exportar mis datos
                        </strong>{" "}
                        (datos en JSON y los PDF adjuntos).
                    </li>
                    <li>
                        La conservación de las historias clínicas exigida por la Resolução CFP nº
                        001/2009 es deber del psicólogo. El aviso existe para que exportes y guardes
                        esos registros fuera de Calendia antes del fin del plazo.
                    </li>
                    <li>
                        Al final del plazo, las cuentas se desactivan y todos los datos se borran de
                        los sistemas de producción en hasta 30 días y de las copias de seguridad en
                        hasta 90 días, cuando estas caducan. Los registros de acceso se conservan
                        solo durante el resto del plazo legal de 6 meses.
                    </li>
                </ul>
            </Section>

            <Section title="10. Tus derechos como titular">
                <p>De conformidad con los Arts. 17–22 de la LGPD, tienes derecho a:</p>
                <ul className="list-disc list-inside space-y-1 pl-2">
                    <li>
                        <strong className="text-foreground">Confirmación y acceso:</strong>{" "}
                        confirmar el tratamiento y acceder a tus datos.
                    </li>
                    <li>
                        <strong className="text-foreground">Corrección:</strong> actualizar datos
                        incompletos o desactualizados (disponible en{" "}
                        <strong className="text-foreground">Perfil</strong> en la plataforma).
                    </li>
                    <li>
                        <strong className="text-foreground">Portabilidad:</strong> descargar una
                        copia completa de tus datos en un archivo .zip, con los datos en JSON y los
                        PDF adjuntos (disponible en{" "}
                        <strong className="text-foreground">Perfil → Exportar mis datos</strong>).
                    </li>
                    <li>
                        <strong className="text-foreground">Eliminación:</strong> eliminar tus datos
                        y cerrar la cuenta (disponible en{" "}
                        <strong className="text-foreground">
                            Perfil → Zona de peligro → Eliminar mi cuenta
                        </strong>
                        , o por correo al DPO).
                    </li>
                    <li>
                        <strong className="text-foreground">Anonimización o bloqueo:</strong> de
                        datos innecesarios o tratados en incumplimiento de la ley.
                    </li>
                    <li>
                        <strong className="text-foreground">
                            Información sobre el uso compartido:
                        </strong>{" "}
                        saber con qué empresas se compartieron tus datos.
                    </li>
                    <li>
                        <strong className="text-foreground">Revocación del consentimiento:</strong>{" "}
                        cuando corresponda, sin perjuicio de la licitud del tratamiento realizado
                        anteriormente.
                    </li>
                    <li>
                        <strong className="text-foreground">Oposición:</strong> oponerte a
                        tratamientos realizados con base en el interés legítimo.
                    </li>
                </ul>
                <p>
                    Para ejercer tus derechos, accede a Perfil en la plataforma o envía un correo a{" "}
                    <a
                        href="mailto:privacidade@calendia.app.br"
                        className="text-primary underline underline-offset-4"
                    >
                        privacidade@calendia.app.br
                    </a>
                    . Respondemos en un plazo de hasta 15 días hábiles.
                </p>
            </Section>

            <Section title="11. Seguridad de la información">
                <p>Adoptamos las siguientes medidas de seguridad técnicas y organizativas:</p>
                <ul className="list-disc list-inside space-y-1 pl-2">
                    <li>
                        Comunicación por <strong className="text-foreground">HTTPS/TLS</strong> en
                        todas las capas.
                    </li>
                    <li>
                        Contraseñas almacenadas con{" "}
                        <strong className="text-foreground">hash seguro</strong> (gestionado por el
                        sistema de autenticación Better Auth).
                    </li>
                    <li>
                        Datos sensibles de pacientes (nombre, CPF, RG, teléfono, dirección, datos
                        financieros, contenido de historias clínicas y documentos) almacenados con{" "}
                        <strong className="text-foreground">cifrado AES-256-GCM en reposo</strong>,
                        con una clave derivada de una variable de entorno y nunca almacenada en la
                        base de datos.
                    </li>
                    <li>
                        Archivos clínicos accesibles solo mediante{" "}
                        <strong className="text-foreground">
                            URL prefirmadas de corta duración
                        </strong>{" "}
                        (Cloudflare R2), nunca por enlaces públicos permanentes.
                    </li>
                    <li>
                        Datos de cada psicólogo{" "}
                        <strong className="text-foreground">
                            aislados por ID de usuario autenticado
                        </strong>{" "}
                        — ningún psicólogo puede acceder a los datos de otro.
                    </li>
                    <li>
                        Monitoreo de errores sin transmisión de PII (Sentry con{" "}
                        <code>sendDefaultPii: false</code>; encabezados sensibles eliminados).
                    </li>
                    <li>
                        Protección contra ataques de fuerza bruta con{" "}
                        <strong className="text-foreground">rate limiting</strong> (límite de
                        solicitudes) en los endpoints de autenticación.
                    </li>
                </ul>
                <p>
                    Ningún servicio en internet tiene garantía total contra intrusiones. En caso de
                    un incidente de seguridad con posible impacto en los titulares, notificaremos a
                    la ANPD (la autoridad nacional de protección de datos de Brasil) y a los
                    afectados dentro del plazo legal.
                </p>
            </Section>

            <Section title="12. Cambios en esta política">
                <p>
                    Podemos actualizar esta política periódicamente. Cuando esto ocurra,
                    actualizaremos la fecha de "última actualización" en la parte superior de esta
                    página e incrementaremos el <em>consentVersion</em> registrado en los nuevos
                    registros de cuenta. En caso de cambios sustanciales, notificaremos al correo
                    registrado.
                </p>
            </Section>

            <Section title="13. Contacto y reclamos">
                <p>
                    Dudas, solicitudes o reclamos relacionados con la privacidad:{" "}
                    <a
                        href="mailto:privacidade@calendia.app.br"
                        className="text-primary underline underline-offset-4"
                    >
                        privacidade@calendia.app.br
                    </a>
                    .
                </p>
                <p>
                    También puedes presentar reclamos ante la{" "}
                    <strong className="text-foreground">
                        Autoridade Nacional de Proteção de Dados (ANPD)
                    </strong>{" "}
                    en{" "}
                    <a
                        href="https://www.gov.br/anpd"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-primary underline underline-offset-4"
                    >
                        www.gov.br/anpd
                    </a>
                    .
                </p>
            </Section>
        </>
    );
}
