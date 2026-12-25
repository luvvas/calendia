import { Section, TranslationNotice } from "./legal-layout";

export default function PrivacyPolicyEnglish() {
    return (
        <>
            <TranslationNotice>
                This is a translation provided to make reading easier. If there is any discrepancy,
                the Portuguese version prevails.
            </TranslationNotice>
            <p className="text-sm text-muted-foreground leading-relaxed">
                <strong className="text-foreground">Calendia</strong> ("we", "our") is a clinical
                management platform for Brazilian psychologists. This Privacy Policy describes how
                we collect, use, store and protect your personal data, in compliance with the{" "}
                <strong className="text-foreground">
                    Lei Geral de Proteção de Dados (Law No. 13,709/2018 — LGPD)
                </strong>
                , Brazil's general data protection law, and the{" "}
                <strong className="text-foreground">
                    Marco Civil da Internet (Law No. 12,965/2014)
                </strong>
                , the law that sets out rights and duties for internet use in Brazil.
            </p>

            <Section title="1. Who we are">
                <p>
                    Calendia is operated by its developers and made available as a web and desktop
                    service. For questions about this policy or the processing of your data, contact
                    our Data Protection Officer (DPO) by email:{" "}
                    <a
                        href="mailto:privacidade@calendia.app.br"
                        className="text-primary underline underline-offset-4"
                    >
                        privacidade@calendia.app.br
                    </a>
                    .
                </p>
                <p>
                    Under no circumstances does Calendia provide psychological, counseling, health
                    or related services. The platform is exclusively an administrative and clinical
                    management tool for use by the professional.
                </p>
            </Section>

            <Section title="2. Explanation of terms">
                <ul className="list-disc list-inside space-y-1 pl-2">
                    <li>
                        <strong className="text-foreground">Controller:</strong> the person or
                        company that decides how personal data will be processed. The psychologist
                        is the controller of their patients' data; Calendia is the controller of the
                        psychologist's registration data.
                    </li>
                    <li>
                        <strong className="text-foreground">Processor:</strong> whoever processes
                        data on behalf of the controller. Calendia acts as the processor of the
                        clinical data of patients entered by the psychologist.
                    </li>
                    <li>
                        <strong className="text-foreground">Data subject:</strong> the person to
                        whom the data belongs.
                    </li>
                    <li>
                        <strong className="text-foreground">Sensitive personal data:</strong>{" "}
                        information about health, biometrics, religious belief, ethnic origin, etc.,
                        with enhanced protection under the LGPD.
                    </li>
                </ul>
            </Section>

            <Section title="3. Data we collect">
                <p>We collect only the data strictly necessary to operate the platform:</p>
                <ul className="list-disc list-inside space-y-1 pl-2">
                    <li>
                        <strong className="text-foreground">
                            Psychologist's registration data:
                        </strong>{" "}
                        full name, email, password (stored with a secure hash), CRP (registration
                        number with the regional psychology council), phone number and city.
                    </li>
                    <li>
                        <strong className="text-foreground">Record of consent:</strong> the date and
                        time at which you agreed to the Terms of Use and this Policy (
                        <em>consentedAt</em>), and the version of the documents in force at that
                        time (<em>consentVersion</em>), stored for LGPD audit purposes.
                    </li>
                    <li>
                        <strong className="text-foreground">Patient data:</strong> information
                        entered by the psychologist (name, contact details, clinical data, clinical
                        records, documents). This data is processed as sensitive personal data
                        (health) and is the responsibility of the psychologist as an independent
                        controller.
                    </li>
                    <li>
                        <strong className="text-foreground">Technical usage data:</strong> session
                        records (authentication token, source IP and user agent stored by the
                        authentication system for session security).
                    </li>
                    <li>
                        <strong className="text-foreground">Access records (logs):</strong> under
                        art. 15 of Law No. 12,965/2014, we store access records (date, time, IP,
                        source port when available and user agent for each sign-in, sign-out and use
                        of the platform; for unsuccessful sign-in attempts, also the email entered,
                        never the password) for 6 (six) months, confidentially and in a secure
                        environment. These records are not visible on the platform and are only
                        provided under a court order (art. 15, §3).
                    </li>
                    <li>
                        <strong className="text-foreground">Feedback:</strong>{" "}
                        when you use &quot;Send feedback&quot;, the message, the screen you were on,
                        your name, your email and any screenshot you attach. Do not include patient
                        data in the message or the image.
                    </li>
                    <li>
                        <strong className="text-foreground">Error reports:</strong> logs of
                        technical failures sent to Sentry, configured not to send personally
                        identifiable data (<code>sendDefaultPii: false</code>; sensitive headers
                        removed before sending).
                    </li>
                </ul>
                <p>
                    We do not directly collect payment data, identity documents (the psychologist's
                    CPF/RG, the Brazilian taxpayer and identity card numbers) or biometric data from
                    the psychologist. Patients' CPF/RG, when entered by the psychologist, is stored
                    with encryption.
                </p>
            </Section>

            <Section title="4. Purposes and legal bases">
                <p>
                    We process your data for the following purposes and on the following legal bases
                    (Art. 7, LGPD):
                </p>
                <ul className="list-disc list-inside space-y-1 pl-2">
                    <li>
                        <strong className="text-foreground">
                            Performance of the contract (Art. 7, V):
                        </strong>{" "}
                        account creation and maintenance, authentication and provision of the
                        platform's modules.
                    </li>
                    <li>
                        <strong className="text-foreground">Consent (Art. 7, I):</strong> recording
                        the date and version of the legal documents accepted at the time of
                        registration.
                    </li>
                    <li>
                        <strong className="text-foreground">
                            Compliance with a legal obligation (Art. 7, II):
                        </strong>{" "}
                        retention of access logs for 6 months (art. 15, Law No. 12,965/2014) and
                        compliance with orders from courts or competent authorities.
                    </li>
                    <li>
                        <strong className="text-foreground">
                            Legitimate interest (Art. 7, IX):
                        </strong>{" "}
                        monitoring of technical errors (Sentry) to ensure the stability and security
                        of the service.
                    </li>
                </ul>
            </Section>

            <Section title="5. Patient data — the psychologist's responsibility">
                <p>
                    The psychologist is the <strong className="text-foreground">controller</strong>{" "}
                    of their patients' personal and clinical data, in accordance with the LGPD.
                    Calendia acts as the <strong className="text-foreground">processor</strong>,
                    processing this data exclusively in accordance with the psychologist's
                    instructions and the purposes of the platform.
                </p>
                <p>
                    All patient data (name, CPF, RG, phone number, address, financial data, clinical
                    records and documents) is stored with{" "}
                    <strong className="text-foreground">AES-256-GCM encryption at rest</strong>, so
                    that only the psychologist who owns the data can view it while authenticated on
                    the platform. Calendia does not read or process patients' clinical content.
                </p>
                <p>
                    The psychologist is entirely responsible for obtaining their patients' consent
                    for the collection and processing of data, in accordance with the LGPD and the
                    Código de Ética Profissional do Psicólogo (the professional code of ethics for
                    psychologists) of the CFP (Conselho Federal de Psicologia, Brazil's Federal
                    Council of Psychology).
                </p>
            </Section>

            <Section title="6. Data sharing">
                <p>Your data is shared only with the following essential service providers:</p>
                <ul className="list-disc list-inside space-y-1 pl-2">
                    <li>
                        <strong className="text-foreground">Hostinger:</strong> the server (VPS)
                        where the application and the database run, located in São Paulo (Brazil).
                    </li>
                    <li>
                        <strong className="text-foreground">Cloudflare:</strong> storage of uploaded
                        files (PDFs) and database backup copies (R2), protection of and network
                        access to the server, relaying of video calls when a direct connection is
                        not possible (TURN) and receipt of contact emails. Cloudflare operates
                        global infrastructure, so there may be an international transfer, based on
                        art. 33, IX of the LGPD (necessary for the performance of the service).
                    </li>
                    <li>
                        <strong className="text-foreground">Resend:</strong> sending of system
                        emails (password reset, email change and session reminders) and of the
                        feedback you send to our team, with the attached screenshot, through the São
                        Paulo region. The company is based in the US, which may involve an
                        international transfer (art. 33, IX of the LGPD).
                    </li>
                    <li>
                        <strong className="text-foreground">Sentry:</strong> error monitoring,
                        configured not to send PII.
                    </li>
                    <li>
                        <strong className="text-foreground">Google (optional):</strong> if the
                        psychologist connects their Google account for Google Calendar
                        synchronization, appointment data is shared with Google as described in
                        section 7 below.
                    </li>
                </ul>
                <p>
                    We do not sell, rent or share your data with third parties for marketing or
                    advertising purposes.
                </p>
            </Section>

            <Section title="7. Google Calendar integration">
                <p>
                    Calendia offers an optional integration with Google Calendar. By connecting your
                    Google account, you authorize Calendia to:
                </p>
                <ul className="list-disc list-inside space-y-1 pl-2">
                    <li>Read your calendar events to synchronize appointments.</li>
                    <li>
                        Create and update events in Google Calendar relating to appointments
                        scheduled on the platform.
                    </li>
                </ul>
                <p>
                    <strong className="text-foreground">
                        The use and transfer to any other app of information received from Google
                        APIs adhere to the{" "}
                        <a
                            href="https://developers.google.com/terms/api-services-user-data-policy"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-primary underline underline-offset-4"
                        >
                            Google API Services User Data Policy
                        </a>
                        , including the Limited Use requirements.
                    </strong>
                </p>
                <ul className="list-disc list-inside space-y-1 pl-2">
                    <li>
                        Data obtained through the Google API (access tokens, calendar information)
                        is not shared with third parties other than those stated in this policy.
                    </li>
                    <li>
                        Google authentication tokens are stored with encryption at rest and in
                        transit (TLS/HTTPS).
                    </li>
                    <li>
                        You can revoke access at any time at{" "}
                        <a
                            href="https://myaccount.google.com/permissions"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-primary underline underline-offset-4"
                        >
                            myaccount.google.com/permissions
                        </a>{" "}
                        or by emailing the DPO. After revocation, the tokens are removed within 30
                        days.
                    </li>
                </ul>
            </Section>

            <Section title="8. Cookies and tracking">
                <p>We use only:</p>
                <ul className="list-disc list-inside space-y-1 pl-2">
                    <li>
                        <strong className="text-foreground">
                            Session cookies (strictly necessary):
                        </strong>{" "}
                        managed by the authentication system to keep your session active. Without
                        these cookies, the service does not work. They expire when the session ends
                        or after the configured period.
                    </li>
                </ul>
                <p>
                    We do not use tracking, advertising or behavioral analytics cookies, or Meta
                    Pixel.
                </p>
            </Section>

            <Section title="9. Data retention">
                <ul className="list-disc list-inside space-y-1 pl-2">
                    <li>Account data is kept while the account is active.</li>
                    <li>
                        After the account is deleted, all personal data, including uploaded files,
                        is removed from production systems within{" "}
                        <strong className="text-foreground">30 days</strong> and from backup copies
                        within <strong className="text-foreground">90 days</strong>, when they
                        expire. The retention required by law described below is excepted.
                    </li>
                    <li>
                        <em>Finalized</em> clinical records are subject to the legal obligation of a
                        minimum retention of 5 years imposed by Resolução CFP nº 001/2009 (the CFP
                        resolution on psychologists' documentation duties). This retention has
                        compliance with a legal obligation as its legal basis (LGPD Art. 7, II) and
                        is a legitimate exception to the right to be forgotten.
                    </li>
                    <li>
                        Access records (logs) are kept for 6 months, under art. 15 of Law No.
                        12,965/2014,{" "}
                        <strong className="text-foreground">
                            including after the account is deleted
                        </strong>
                        , for compliance with a legal obligation (LGPD Art. 7, II, and Art. 16, I).
                        At the end of this period, they are deleted automatically.
                    </li>
                    <li>Anonymized error logs may be retained by Sentry for up to 90 days.</li>
                </ul>
                <p className="mt-4 font-medium text-foreground">If Calendia is discontinued</p>
                <ul className="list-disc list-inside space-y-1 pl-2">
                    <li>
                        We will give at least{" "}
                        <strong className="text-foreground">90 days' notice</strong>, by email (to
                        each account's sign-in address) and on the platform itself, unless a court
                        order or legal obligation requires a shorter period.
                    </li>
                    <li>
                        During this period, the platform continues to work and the complete export
                        remains available in{" "}
                        <strong className="text-foreground">
                            Profile → Security → Export my data
                        </strong>{" "}
                        (data in JSON and the attached PDFs).
                    </li>
                    <li>
                        Keeping clinical records as required by Resolução CFP nº 001/2009 is the
                        psychologist's duty. The notice exists so that you can export these records
                        and keep them outside Calendia before the period ends.
                    </li>
                    <li>
                        At the end of the period, accounts are deactivated and all data is deleted
                        from production systems within 30 days and from backup copies within 90
                        days, when they expire. Access records are kept only for the remainder of
                        the 6-month legal period.
                    </li>
                </ul>
            </Section>

            <Section title="10. Your rights as a data subject">
                <p>In accordance with Arts. 17–22 of the LGPD, you have the right to:</p>
                <ul className="list-disc list-inside space-y-1 pl-2">
                    <li>
                        <strong className="text-foreground">Confirmation and access:</strong>{" "}
                        confirm the processing and access your data.
                    </li>
                    <li>
                        <strong className="text-foreground">Correction:</strong> update incomplete
                        or outdated data (available in{" "}
                        <strong className="text-foreground">Profile</strong> on the platform).
                    </li>
                    <li>
                        <strong className="text-foreground">Portability:</strong> download a
                        complete copy of your data in a .zip file, with the data in JSON and the
                        attached PDFs (available in{" "}
                        <strong className="text-foreground">Profile → Export my data</strong>).
                    </li>
                    <li>
                        <strong className="text-foreground">Deletion:</strong> remove your data and
                        close the account (available in{" "}
                        <strong className="text-foreground">
                            Profile → Danger zone → Delete my account
                        </strong>
                        , or by emailing the DPO).
                    </li>
                    <li>
                        <strong className="text-foreground">Anonymization or blocking:</strong> of
                        data that is unnecessary or processed in breach of the law.
                    </li>
                    <li>
                        <strong className="text-foreground">Information about sharing:</strong> know
                        which companies your data has been shared with.
                    </li>
                    <li>
                        <strong className="text-foreground">Withdrawal of consent:</strong> where
                        applicable, without affecting the lawfulness of processing carried out
                        previously.
                    </li>
                    <li>
                        <strong className="text-foreground">Objection:</strong> object to processing
                        carried out on the basis of legitimate interest.
                    </li>
                </ul>
                <p>
                    To exercise your rights, go to Profile on the platform or send an email to{" "}
                    <a
                        href="mailto:privacidade@calendia.app.br"
                        className="text-primary underline underline-offset-4"
                    >
                        privacidade@calendia.app.br
                    </a>
                    . We respond within 15 business days.
                </p>
            </Section>

            <Section title="11. Information security">
                <p>We adopt the following technical and organizational security measures:</p>
                <ul className="list-disc list-inside space-y-1 pl-2">
                    <li>
                        Communication via <strong className="text-foreground">HTTPS/TLS</strong> at
                        all layers.
                    </li>
                    <li>
                        Passwords stored with a{" "}
                        <strong className="text-foreground">secure hash</strong> (managed by the
                        Better Auth authentication system).
                    </li>
                    <li>
                        Sensitive patient data (name, CPF, RG, phone number, address, financial
                        data, content of clinical records and documents) stored with{" "}
                        <strong className="text-foreground">AES-256-GCM encryption at rest</strong>,
                        with a key derived from an environment variable and never stored in the
                        database.
                    </li>
                    <li>
                        Clinical files accessible only through{" "}
                        <strong className="text-foreground">short-lived pre-signed URLs</strong>{" "}
                        (Cloudflare R2), never through permanent public links.
                    </li>
                    <li>
                        Each psychologist's data{" "}
                        <strong className="text-foreground">
                            isolated by authenticated user ID
                        </strong>{" "}
                        — no psychologist can access another's data.
                    </li>
                    <li>
                        Error monitoring without transmission of PII (Sentry with{" "}
                        <code>sendDefaultPii: false</code>; sensitive headers removed).
                    </li>
                    <li>
                        Protection against brute-force attacks with{" "}
                        <strong className="text-foreground">rate limiting</strong> on authentication
                        endpoints.
                    </li>
                </ul>
                <p>
                    No service on the internet is fully guaranteed against intrusions. In the event
                    of a security incident with a potential impact on data subjects, we will notify
                    the ANPD (Brazil's National Data Protection Authority) and those affected within
                    the legal deadline.
                </p>
            </Section>

            <Section title="12. Changes to this policy">
                <p>
                    We may update this policy periodically. When this happens, we will update the
                    "last updated" date at the top of this page and increment the{" "}
                    <em>consentVersion</em> recorded in new registrations. For material changes, we
                    will send a notification to the registered email address.
                </p>
            </Section>

            <Section title="13. Contact and complaints">
                <p>
                    Privacy-related questions, requests or complaints:{" "}
                    <a
                        href="mailto:privacidade@calendia.app.br"
                        className="text-primary underline underline-offset-4"
                    >
                        privacidade@calendia.app.br
                    </a>
                    .
                </p>
                <p>
                    You can also file a complaint with the{" "}
                    <strong className="text-foreground">
                        Autoridade Nacional de Proteção de Dados (ANPD)
                    </strong>{" "}
                    at{" "}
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
