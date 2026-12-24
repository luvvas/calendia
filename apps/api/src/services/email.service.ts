import nodemailer from "nodemailer";
import { APP_TIME_ZONE } from "../lib/work-schedule";
import { t } from "../i18n";

function createTransporter() {
    if (!process.env.SMTP_HOST) {
        return null;
    }
    return nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT) || 587,
        secure: process.env.SMTP_SECURE === "true",
        connectionTimeout: 20_000,
        greetingTimeout: 20_000,
        socketTimeout: 30_000,
        auth: {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_PASS,
        },
    });
}

const transporter = createTransporter();

const BRAND = "Calendia";
const CONTACT = "contato@calendia.app.br";
const DEFAULT_FROM = '"Calendia" <noreply@calendia.app.br>';

export type EmailOutcome = "sent" | "not_configured";

export interface SessionReminderEmail {
    to: string;
    psychologistName: string;
    startsAt: Date;
    sessionType: string;
    meetingUrl: string | null;
}

export interface FeedbackEmail {
    category: string;
    message: string;
    page: string;
    userName: string;
    userEmail: string;
    screenshotBase64?: string;
}

export const SCREENSHOT_DATA_URL = /^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/]+={0,2})$/;

const FEEDBACK_CATEGORY_LABELS: Record<string, string> = {
    confuso: "Está confuso",
    nao_funciona: "Não funciona",
    sugestao: "Sugestão",
    outro: "Outro",
};

function escapeHtml(value: string): string {
    return value
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

function singleLine(value: string): string {
    return value.replace(/[\r\n]+/g, " ").trim();
}

function formatInZone(date: Date, options: Intl.DateTimeFormatOptions): string {
    return new Intl.DateTimeFormat("pt-BR", { timeZone: APP_TIME_ZONE, ...options }).format(date);
}

export function buildSessionReminder(reminder: SessionReminderEmail) {
    const psychologist = singleLine(reminder.psychologistName);
    const day = formatInZone(reminder.startsAt, { weekday: "long", day: "numeric", month: "long" });
    const shortDay = formatInZone(reminder.startsAt, { day: "2-digit", month: "2-digit" });
    const time = formatInZone(reminder.startsAt, { hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
    const online = reminder.sessionType === "online";
    const modality = online ? "Online" : "Presencial";
    const link = online && reminder.meetingUrl ? reminder.meetingUrl : null;

    const subject = `Lembrete: sessão com ${psychologist} em ${shortDay} às ${time}`;
    const text = [
        "Olá!",
        "",
        `Este é um lembrete da sua sessão com ${psychologist}.`,
        "",
        `Data: ${day}`,
        `Horário: ${time}`,
        `Modalidade: ${modality}`,
        ...(link ? [`Link da teleconsulta: ${link}`] : []),
        "",
        "Se não puder comparecer, avise a sua psicóloga.",
    ].join("\n");
    const linkBlock = link
        ? `
  <p style="margin:24px 0;">
    <a href="${escapeHtml(link)}"
       style="display:inline-block;padding:12px 24px;background:#a95a45;color:#fff;border-radius:8px;text-decoration:none;font-weight:600;">
      Entrar na teleconsulta
    </a>
  </p>`
        : "";
    const html = `
<div style="font-family:sans-serif;max-width:480px;margin:0 auto;padding:24px;color:#2a211c;">
  <p style="margin:0 0 24px;font-size:22px;font-weight:700;color:#a95a45;">Calendia</p>
  <h2 style="margin-bottom:8px;color:#2a211c;">Lembrete de sessão</h2>
  <p style="color:#5c4f45;">Este é um lembrete da sua sessão com <strong>${escapeHtml(psychologist)}</strong>.</p>
  <p style="color:#2a211c;margin:16px 0;line-height:1.6;">
    <strong>Data:</strong> ${escapeHtml(day)}<br />
    <strong>Horário:</strong> ${time}<br />
    <strong>Modalidade:</strong> ${modality}
  </p>${linkBlock}
  <p style="color:#7a6c62;font-size:0.85rem;">Se não puder comparecer, avise a sua psicóloga.</p>
</div>`;

    return { subject, text, html };
}

export function buildEmailChangeVerification(newEmail: string, url: string) {
    const subject = t("email.changeVerification.subject");
    const text = [
        t("email.greeting"),
        "",
        t("email.changeRequested", { brand: BRAND, email: newEmail }),
        t("email.changeVerification.openLink"),
        "",
        url,
        "",
        t("email.changeVerification.expires"),
        t("email.changeVerification.ignore"),
    ].join("\n");
    const html = `
<div style="font-family:sans-serif;max-width:480px;margin:0 auto;padding:24px;color:#2a211c;">
  <p style="margin:0 0 24px;font-size:22px;font-weight:700;color:#a95a45;">Calendia</p>
  <h2 style="margin-bottom:8px;color:#2a211c;">${t("email.changeVerification.title")}</h2>
  <p style="color:#5c4f45;">${t("email.changeRequested", { brand: `<strong>${BRAND}</strong>`, email: `<strong>${escapeHtml(newEmail)}</strong>` })}</p>
  <p style="margin:24px 0;">
    <a href="${escapeHtml(url)}"
       style="display:inline-block;padding:12px 24px;background:#a95a45;color:#fff;border-radius:8px;text-decoration:none;font-weight:600;">
      ${t("email.changeVerification.button")}
    </a>
  </p>
  <p style="color:#7a6c62;font-size:0.85rem;">${t("email.changeVerification.expires")}</p>
  <p style="color:#7a6c62;font-size:0.85rem;">${t("email.changeVerification.ignore")}</p>
</div>`;

    return { subject, text, html };
}

export function buildEmailChangeNotice(newEmail: string) {
    const subject = t("email.changeNotice.subject");
    const text = [
        t("email.greeting"),
        "",
        t("email.changeRequested", { brand: BRAND, email: newEmail }),
        t("email.changeNotice.pending"),
        "",
        t("email.changeNotice.wasYou"),
        t("email.changeNotice.notYou", { contact: CONTACT }),
    ].join("\n");
    const html = `
<div style="font-family:sans-serif;max-width:480px;margin:0 auto;padding:24px;color:#2a211c;">
  <p style="margin:0 0 24px;font-size:22px;font-weight:700;color:#a95a45;">Calendia</p>
  <h2 style="margin-bottom:8px;color:#2a211c;">${t("email.changeNotice.title")}</h2>
  <p style="color:#5c4f45;">${t("email.changeRequested", { brand: `<strong>${BRAND}</strong>`, email: `<strong>${escapeHtml(newEmail)}</strong>` })}</p>
  <p style="color:#5c4f45;">${t("email.changeNotice.pending")}</p>
  <p style="color:#5c4f45;">${t("email.changeNotice.wasYou")}</p>
  <p style="color:#7a6c62;font-size:0.85rem;">${t("email.changeNotice.notYou", { contact: `<a href="mailto:${CONTACT}" style="color:#a95a45;">${CONTACT}</a>` })}</p>
</div>`;

    return { subject, text, html };
}

export function buildFeedback(feedback: FeedbackEmail) {
    const category = FEEDBACK_CATEGORY_LABELS[feedback.category] ?? feedback.category;
    const userName = singleLine(feedback.userName);
    const page = singleLine(feedback.page);
    const image = feedback.screenshotBase64?.match(SCREENSHOT_DATA_URL);
    const attachments = image
        ? [
              {
                  filename: `captura.${image[1] === "jpeg" ? "jpg" : image[1]}`,
                  content: Buffer.from(image[2], "base64"),
                  contentType: `image/${image[1]}`,
              },
          ]
        : [];

    const subject = `Feedback: ${category} (${userName})`;
    const text = [
        feedback.message,
        "",
        `Tela: ${page}`,
        `Enviado por: ${userName} <${feedback.userEmail}>`,
        `Captura de tela: ${image ? "em anexo" : "não enviada"}`,
    ].join("\n");
    const html = `
<div style="font-family:sans-serif;max-width:560px;margin:0 auto;padding:24px;color:#2a211c;">
  <p style="margin:0 0 24px;font-size:22px;font-weight:700;color:#a95a45;">Calendia</p>
  <h2 style="margin-bottom:8px;color:#2a211c;">${escapeHtml(category)}</h2>
  <p style="color:#2a211c;line-height:1.6;white-space:pre-wrap;">${escapeHtml(feedback.message)}</p>
  <p style="color:#5c4f45;font-size:0.85rem;line-height:1.6;">
    <strong>Tela:</strong> ${escapeHtml(page)}<br />
    <strong>Enviado por:</strong> ${escapeHtml(userName)} (${escapeHtml(feedback.userEmail)})<br />
    <strong>Captura de tela:</strong> ${image ? "em anexo" : "não enviada"}
  </p>
</div>`;

    return { subject, text, html, attachments };
}

export const emailService = {
    isConfigured(): boolean {
        return transporter !== null;
    },

    async sendSessionReminder(reminder: SessionReminderEmail): Promise<EmailOutcome> {
        if (!transporter) {
            return "not_configured";
        }
        const { subject, text, html } = buildSessionReminder(reminder);
        await transporter.sendMail({
            from: process.env.SMTP_FROM || DEFAULT_FROM,
            to: reminder.to,
            subject,
            text,
            html,
        });
        return "sent";
    },

    async sendFeedback(feedback: FeedbackEmail): Promise<EmailOutcome> {
        if (!transporter) {
            return "not_configured";
        }
        await transporter.sendMail({
            from: process.env.SMTP_FROM || DEFAULT_FROM,
            to: CONTACT,
            replyTo: { name: singleLine(feedback.userName), address: feedback.userEmail },
            ...buildFeedback(feedback),
        });
        return "sent";
    },

    async sendEmailChangeVerification(newEmail: string, url: string): Promise<EmailOutcome> {
        if (!transporter) {
            console.warn("[email] SMTP não configurado. E-mail de confirmação da troca de e-mail não enviado.");
            return "not_configured";
        }
        const { subject, text, html } = buildEmailChangeVerification(newEmail, url);
        await transporter.sendMail({ from: process.env.SMTP_FROM || DEFAULT_FROM, to: newEmail, subject, text, html });
        return "sent";
    },

    async sendEmailChangeNotice(currentEmail: string, newEmail: string): Promise<EmailOutcome> {
        if (!transporter) {
            console.warn("[email] SMTP não configurado. Aviso de troca de e-mail não enviado.");
            return "not_configured";
        }
        const { subject, text, html } = buildEmailChangeNotice(newEmail);
        await transporter.sendMail({ from: process.env.SMTP_FROM || DEFAULT_FROM, to: currentEmail, subject, text, html });
        return "sent";
    },

    async sendPasswordReset(to: string, resetUrl: string): Promise<void> {
        if (!transporter) {
            console.warn("[email] SMTP não configurado. E-mail de redefinição de senha não enviado.");
            return;
        }
        await transporter.sendMail({
            from: process.env.SMTP_FROM || DEFAULT_FROM,
            to,
            subject: t("email.passwordReset.subject"),
            text: t("email.passwordReset.text", { url: resetUrl }),
            html: `
<div style="font-family:sans-serif;max-width:480px;margin:0 auto;padding:24px;color:#2a211c;">
  <p style="margin:0 0 24px;font-size:22px;font-weight:700;color:#a95a45;">Calendia</p>
  <h2 style="margin-bottom:8px;color:#2a211c;">${t("email.passwordReset.title")}</h2>
  <p style="color:#5c4f45;">${t("email.passwordReset.intro", { brand: `<strong>${BRAND}</strong>` })}</p>
  <p style="margin:24px 0;">
    <a href="${resetUrl}"
       style="display:inline-block;padding:12px 24px;background:#a95a45;color:#fff;border-radius:8px;text-decoration:none;font-weight:600;">
      ${t("email.passwordReset.button")}
    </a>
  </p>
  <p style="color:#7a6c62;font-size:0.85rem;">${t("email.passwordReset.ignore")}</p>
  <p style="color:#7a6c62;font-size:0.85rem;">${t("email.passwordReset.expires")}</p>
</div>`,
        });
    },
};
