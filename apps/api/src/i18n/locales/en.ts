import type { Catalog } from "../types";

const en: Catalog = {
    auth: {
        required: "You need to be signed in to access this feature.",
        featureUnavailable: "This feature is not available for your account yet.",
        exportSignIn: "Sign in to export your data.",
        betaInviteRequired: "Sign-up is open to beta guests only. Use the same email you entered in the application form.",
        wrongPassword: "The current password is incorrect.",
        emailInUse: "This email is already used by another Calendia account.",
    },
    recordIssue: {
        invalid: "Check the request details and the period.",
        empty: "No finalized record or document found to issue.",
    },
    rateLimit: {
        feedback: "You've already sent a lot of feedback today. Try again tomorrow.",
        recordIssue: "Too many records issued in a row. Try again in 1 hour.",
        signIn: "Too many sign-in attempts. Try again in 15 minutes.",
        passwordReset: "Too many password reset requests. Try again in 1 hour.",
        changePassword: "Too many password change attempts. Try again in 15 minutes.",
        changeEmail: "Too many email change requests. Try again in 1 hour.",
        export: "Too many exports in a row. Try again in 1 hour.",
        default: "Too many requests. Try again in a moment.",
    },
    form: {
        copyTitle: "{{title}} (copy)",
        archived: "This form is archived. Unarchive it to send it.",
        alreadyAnswered: "This form has already been answered.",
    },
    notFound: {
        form: "Form not found.",
        formRequest: "Sent form not found.",
        patient: "Patient not found.",
        appointment: "Appointment not found.",
        series: "Series not found.",
        room: "Room not found.",
        clinic: "Clinic not found.",
        clinicOrPermission: "Clinic not found or no permission.",
        invite: "Invitation not found.",
        file: "File not found.",
        document: "Document not found.",
        record: "Record not found",
        payment: "Payment not found.",
        openCharge: "Open charge not found.",
    },
    validation: {
        time: "Use the HH:MM format",
        timeShort: "Use HH:MM",
        shiftEnd: "The shift must end after it starts",
        email: "Invalid email",
        cpf: "Invalid CPF",
        date: "Invalid date",
        state: "Invalid state code",
        httpUrl: "Only http(s) URLs are accepted.",
        pdfOnly: "Only PDF files are accepted.",
        fileTooLarge: "The file must be 10MB or smaller.",
    },
    appointment: {
        missedCannotMove: "A no-show cannot change day or time. Create a new appointment.",
        endAfterStart: "The session must end after it starts.",
        timeRange: "{{start}} to {{end}}",
        roomConflict: "from {{start}} to {{end}} ({{who}})",
        ownSession: "your session",
        roomBusy: "The room is already taken {{conflicts}}. Choose another room or time.",
        sessionConflict: "there is already a session from {{ranges}}",
        outsideSchedule: "the time is outside your working hours",
        confirmOne: "Confirm the appointment: {{first}}.",
        confirmTwo: "Confirm the appointment: {{first}} and {{second}}.",
        moreDates: "{{dates}} and {{more}} more",
        roomBusyDates_one: "The room is already taken on {{count}} date ({{dates}}). Choose another room or time, or skip that date.",
        roomBusyDates_other: "The room is already taken on {{count}} dates ({{dates}}). Choose another room or time, or skip those dates.",
        confirmDates: "Confirm the appointment: {{busy}} of {{total}} dates clash with other times or fall outside your working hours ({{dates}}).",
        repeatRequired: "Enter the number of weeks or the end date.",
        extendWeeks: "Enter how many weeks to add to the series.",
        seriesRange: "The end date must be after the first session and at most {{max}} weeks later.",
        noDatesLeft: "There are no dates left to schedule.",
    },
    google: {
        linkExpired: "Invalid or expired connection link. Click connect again.",
        notConnected: "Google Calendar is not connected. Connect it again to sync.",
        readFailed: "Google Calendar could not be read. Try again in a moment.",
        connectFailed: "Could not connect to Google Calendar. Try again.",
        untitled: "Untitled",
    },
    billing: {
        selectCharge: "Select at least one charge.",
        chargeNotOpen: "One of the selected charges is no longer open. Refresh the screen and try again.",
        priceRequired: "Enter this patient's session fee to charge.",
        linkedToPayment: "This income came from a session payment. To correct it, undo the payment in the patient's Finances tab.",
    },
    clinic: {
        ownerCannotLeave: "The owner cannot leave their own clinic. Delete the clinic if needed.",
        ownerCannotRemoveSelf: "The owner cannot remove themselves from their own clinic.",
    },
    record: {
        finalizedUpdate: "Finalized records cannot be changed.",
        finalizedDelete: "Finalized records cannot be deleted.",
        emptyFinalize: "Write the text or attach a PDF before signing.",
        fileDeleteFailed: "The PDF could not be deleted right now, so nothing was changed. Try again.",
        unreadable: "This record could not be read. To protect its content, it cannot be edited or signed. Contact support.",
    },
    email: {
        greeting: "Hello!",
        changeVerification: {
            subject: "Confirm your new email — Calendia",
            title: "Confirm your new email",
            openLink: "To confirm, open the link below:",
            button: "Confirm new email",
            expires: "The change only takes effect after you confirm. The link expires in 1 hour.",
            ignore: "If you did not request this change, ignore this email.",
        },
        changeRequested: "A request was made to change the sign-in email of your {{brand}} account to {{email}}.",
        changeNotice: {
            subject: "Request to change your account email — Calendia",
            title: "Email change request",
            pending: "The change only takes effect once someone confirms it through the link sent to the new address.",
            wasYou: "If it was you, there is nothing else to do.",
            notYou: "If it was not you, change your password in Profile, under Security, and write to {{contact}}.",
        },
        passwordReset: {
            subject: "Password reset — Calendia",
            title: "Password reset",
            text: `Click the link below to reset your password:

{{url}}

If you did not request this, ignore this email. The link expires in 1 hour.`,
            intro: "We received a request to reset the password of your {{brand}} account.",
            button: "Reset password",
            ignore: "If you did not request a password reset, ignore this email. Your account remains protected.",
            expires: "The link expires in 1 hour.",
        },
    },
    export: {
        document: 'Document "{{title}}" ({{day}})',
        record: 'Clinical record "{{title}}" ({{day}})',
        readme: `Export of your Calendia data
Generated on {{exportedAt}} (UTC).

dados.json
  All account data in JSON: profile, patients, clinical records, documents,
  appointments, financial entries, charges, payments, forms and answers.
  The "arquivo" fields point to the matching PDF inside this .zip.

arquivos/pacientes/<paciente>/prontuario/
  PDFs attached to each patient's clinical records.
arquivos/pacientes/<paciente>/documentos/
  PDFs of the documents linked to each patient.
arquivos/documentos-gerais/
  PDFs of documents without a patient (templates, for example).

This file contains your patients' health data. Keep it in a safe place
and delete any copies you no longer need.`,
        missing: `Files that could not be included (they were not found in storage):
{{items}}
If you need them, write to contato@calendia.app.br.`,
    },
};

export default en;
