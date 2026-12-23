import { Section, TranslationNotice } from "./legal-layout";

export default function TermsOfUseEnglish() {
    return (
        <>
            <TranslationNotice>
                This is a translation provided to make reading easier. If there is any discrepancy,
                the Portuguese version prevails.
            </TranslationNotice>
            <p className="text-sm text-muted-foreground leading-relaxed">
                By creating an account or using{" "}
                <strong className="text-foreground">Calendia</strong>, you agree to these Terms of
                Use. Read them carefully. If you do not agree, do not use the platform. We recommend
                that you save or print a copy of this document.
            </p>

            <Section title="1. Description of the service">
                <p>
                    Calendia is a clinical management platform for Brazilian psychologists, which
                    provides the following modules:
                </p>
                <ul className="list-disc list-inside space-y-1 pl-2">
                    <li>Appointment scheduling;</li>
                    <li>Patient management;</li>
                    <li>Electronic clinical records;</li>
                    <li>Document and file management;</li>
                    <li>Financial management;</li>
                    <li>Video calls for online sessions;</li>
                    <li>Google Calendar synchronization (optional).</li>
                </ul>
                <p>
                    Under no circumstances does Calendia provide psychological, laboratory,
                    counseling, health or related services. The platform does not determine
                    diagnoses, treatments or clinical procedures — it only enables the professional
                    to record and manage them.
                </p>
                <p>
                    Calendia is not responsible for clinical decisions, professional conduct or any
                    practice of the psychologist who uses the platform. Clinical practice is
                    entirely independent of the platform and is the sole responsibility of the
                    professional.
                </p>
            </Section>

            <Section title="2. Eligibility">
                <p>To use Calendia you must:</p>
                <ul className="list-disc list-inside space-y-1 pl-2">
                    <li>Be over 18 years of age.</li>
                    <li>
                        Be a psychology professional with an active registration with the Conselho
                        Federal de Psicologia (CFP, Brazil's Federal Council of Psychology) or with
                        a regional council (CRP).
                    </li>
                    <li>Provide true information and keep it up to date.</li>
                </ul>
                <p>
                    We may refuse, suspend or cancel a user's account if we suspect fraud, false
                    information or a breach of these Terms.
                </p>
            </Section>

            <Section title="3. Account creation and security">
                <p>
                    You are responsible for keeping your password confidential and for all
                    activities carried out under your account. In the event of unauthorized use,
                    notify us immediately at{" "}
                    <a
                        href="mailto:contato@calendia.app.br"
                        className="text-primary underline underline-offset-4"
                    >
                        contato@calendia.app.br
                    </a>
                    .
                </p>
                <p>
                    When you create your account, we record the date, time and version of the legal
                    documents accepted (<em>consentedAt</em> and <em>consentVersion</em>) as
                    auditable evidence of consent, as required by the LGPD (Lei Geral de Proteção de
                    Dados, Law No. 13,709/2018, Brazil's general data protection law).
                </p>
            </Section>

            <Section title="4. Acceptable use">
                <p>
                    You agree to use Calendia only for lawful and ethical purposes. It is prohibited
                    to:
                </p>
                <ul className="list-disc list-inside space-y-1 pl-2">
                    <li>
                        Enter false data or data of patients with whom there is no legitimate
                        clinical relationship.
                    </li>
                    <li>
                        Use the platform for purposes unrelated to clinical practice in psychology.
                    </li>
                    <li>
                        Attempt to access other psychologists' accounts or data that does not belong
                        to you.
                    </li>
                    <li>
                        Carry out reverse engineering, scraping, attacks on the infrastructure or
                        intrusion attempts.
                    </li>
                    <li>Share access credentials with unauthorized third parties.</li>
                    <li>
                        Hold Calendia responsible for the conduct of other users registered on the
                        platform.
                    </li>
                </ul>
                <p>
                    At the sign of any breach of conduct, the user may be blocked or have their
                    account closed, without the need for prior notice.
                </p>
            </Section>

            <Section title="5. Patient data — controller and processor">
                <p>
                    The psychologist is the <strong className="text-foreground">controller</strong>{" "}
                    of the personal and clinical data of their patients entered on the platform, as
                    defined by the LGPD. Calendia acts as the{" "}
                    <strong className="text-foreground">processor</strong> of this data, processing
                    it exclusively in accordance with the psychologist's instructions and the
                    purposes of the platform.
                </p>
                <p>The psychologist is entirely responsible for:</p>
                <ul className="list-disc list-inside space-y-1 pl-2">
                    <li>
                        Obtaining appropriate consent from patients for the collection and
                        processing of data, as required by the LGPD and the Código de Ética
                        Profissional do Psicólogo (the professional code of ethics for
                        psychologists).
                    </li>
                    <li>
                        Ensuring that the use of the platform complies with CFP rules and other
                        regulations applicable to professional practice.
                    </li>
                    <li>
                        Maintaining confidentiality and professional secrecy with regard to the
                        clinical information recorded.
                    </li>
                    <li>
                        Being aware that keeping patient data is an obligation of the professional
                        imposed by the professional council (Resolução CFP nº 001/2009, the CFP
                        resolution on psychologists' documentation duties — minimum retention of 5
                        years for clinical records). Calendia provides storage as a tool, but the
                        legal responsibility for retention lies with the psychologist.
                    </li>
                </ul>
                <p>
                    Calendia does not access, read or process patients' clinical content. All
                    sensitive data is stored with AES-256-GCM encryption at rest, accessible only by
                    the authenticated psychologist.
                </p>
            </Section>

            <Section title="6. Google Calendar integration">
                <p>
                    The integration with Google Calendar is optional. By connecting your Google
                    account, you authorize Calendia to read, create and update calendar events
                    linked to your appointments. Calendia does not access, modify or delete other
                    Google events or data outside the authorized scope.
                </p>
                <p>
                    The use of Google APIs adheres to the{" "}
                    <a
                        href="https://developers.google.com/terms/api-services-user-data-policy"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-primary underline underline-offset-4"
                    >
                        Google API Services User Data Policy
                    </a>
                    , including the Limited Use requirements. Google data is not shared with third
                    parties other than those stated in the Privacy Policy.
                </p>
                <p>
                    You can revoke access at any time at{" "}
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

            <Section title="7. Availability and changes to the service">
                <p>
                    We make reasonable efforts to keep the service available, but we do not
                    guarantee uninterrupted availability. We may modify, suspend or discontinue
                    features with reasonable prior notice, except in cases of technical or legal
                    urgency.
                </p>
                <p>
                    Calendia reserves the right to unilaterally modify the platform, its
                    configuration, presentation or features. Continued use after changes are
                    published confirms acceptance of the new conditions.
                </p>
                <p>
                    If Calendia is discontinued, we will give at least{" "}
                    <strong className="text-foreground">90 days' notice</strong>, by email and on
                    the platform, unless a court order or legal obligation requires a shorter
                    period. During this period the service continues to work and the complete data
                    export remains available, so that you can keep your records, including clinical
                    records, whose retention is the psychologist's duty. Details on data deletion
                    are in the Privacy Policy, section 9.
                </p>
            </Section>

            <Section title="8. Intellectual property">
                <p>
                    All of Calendia's source code, design, trademarks and content are the property
                    of its developers. Use of the platform does not transfer any intellectual
                    property rights to the user.
                </p>
                <p>
                    The data you enter (profile, patients, documents) remains your property. We
                    grant you a limited, non-exclusive and non-transferable license to access it
                    through the platform.
                </p>
                <p>
                    The following are prohibited: reverse engineering, copying, plagiarism,
                    modification or redistribution of any content of the platform, under penalty of
                    civil and criminal liability.
                </p>
            </Section>

            <Section title="9. Disclaimer and limitation of liability">
                <p>Calendia is not responsible for:</p>
                <ul className="list-disc list-inside space-y-1 pl-2">
                    <li>The psychologist's conduct, diagnoses or any clinical practice.</li>
                    <li>Improper use of the platform by the psychologist.</li>
                    <li>The entry of false information by users.</li>
                    <li>Loss of data caused by force majeure or third-party failure.</li>
                    <li>Damage arising from misuse or use in breach of these Terms.</li>
                    <li>
                        Breaches of confidentiality arising from the improper sharing of credentials
                        by the user.
                    </li>
                    <li>Any unavailability of the platform not caused directly by Calendia.</li>
                </ul>
                <p>
                    Calendia is provided "as is". Our total liability, in any event, is limited to
                    the amount paid for the service in the last 12 months (or zero, if the service
                    is free of charge).
                </p>
            </Section>

            <Section title="10. Termination">
                <p>
                    You can close your account at any time in{" "}
                    <strong className="text-foreground">Profile → Danger zone</strong>. We may
                    suspend or close your account in the event of a breach of these Terms, with or
                    without prior notice depending on the severity.
                </p>
                <p>
                    After the account is closed, the data is removed in accordance with the Privacy
                    Policy, subject to legal retention obligations (finalized clinical records — 5
                    years; access logs — 6 months).
                </p>
            </Section>

            <Section title="11. Changes to these Terms">
                <p>
                    We may unilaterally add or modify clauses. The updated version will be valid
                    from its publication. If the change requires the user's consent, we will present
                    the option to accept or refuse it before applying it.
                </p>
            </Section>

            <Section title="12. Governing law and jurisdiction">
                <p>
                    These Terms are governed by the laws of the Federative Republic of Brazil. The
                    courts of the judicial district (comarca) of Curitiba — PR are chosen to settle
                    any disputes, unless otherwise provided by law.
                </p>
            </Section>

            <Section title="13. Contact">
                <p>
                    Questions about these Terms:{" "}
                    <a
                        href="mailto:contato@calendia.app.br"
                        className="text-primary underline underline-offset-4"
                    >
                        contato@calendia.app.br
                    </a>
                    .
                </p>
                <p>
                    For privacy and data protection matters:{" "}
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
