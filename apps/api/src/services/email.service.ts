import nodemailer from "nodemailer";

function createTransporter() {
    if (!process.env.SMTP_HOST) {
        return null;
    }
    return nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT) || 587,
        secure: process.env.SMTP_SECURE === "true",
        auth: {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_PASS,
        },
    });
}

const transporter = createTransporter();

export const emailService = {
    async sendPasswordReset(to: string, resetUrl: string): Promise<void> {
        if (!transporter) {
            console.warn("[email] SMTP não configurado. E-mail de redefinição de senha não enviado.");
            return;
        }
        await transporter.sendMail({
            from: process.env.SMTP_FROM || '"Calendia" <noreply@calendia.app.br>',
            to,
            subject: "Redefinição de senha — Calendia",
            text: `Clique no link abaixo para redefinir sua senha:\n\n${resetUrl}\n\nSe você não solicitou isso, ignore este email. O link expira em 1 hora.`,
            html: `
<div style="font-family:sans-serif;max-width:480px;margin:0 auto;padding:24px;color:#2a211c;">
  <p style="margin:0 0 24px;font-size:22px;font-weight:700;color:#a95a45;">Calendia</p>
  <h2 style="margin-bottom:8px;color:#2a211c;">Redefinição de senha</h2>
  <p style="color:#5c4f45;">Recebemos uma solicitação para redefinir a senha da sua conta na <strong>Calendia</strong>.</p>
  <p style="margin:24px 0;">
    <a href="${resetUrl}"
       style="display:inline-block;padding:12px 24px;background:#a95a45;color:#fff;border-radius:8px;text-decoration:none;font-weight:600;">
      Redefinir senha
    </a>
  </p>
  <p style="color:#7a6c62;font-size:0.85rem;">Se você não solicitou a redefinição de senha, ignore este email. Seu acesso permanece protegido.</p>
  <p style="color:#7a6c62;font-size:0.85rem;">O link expira em 1 hora.</p>
</div>`,
        });
    },
};
