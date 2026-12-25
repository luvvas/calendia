import { TRPCError } from "@trpc/server";
import { randomUUID } from "crypto";
import { and, count, eq, gte } from "drizzle-orm";
import { db } from "../db";
import { feedback, user } from "../db/schema";
import { t } from "../i18n";
import { emailService, type FeedbackEmail } from "./email.service";

export const MAX_FEEDBACK_PER_DAY = 10;
const DAY_MS = 24 * 60 * 60 * 1000;

async function notifyByEmail(id: string, data: FeedbackEmail) {
    try {
        const outcome = await emailService.sendFeedback(data);
        if (outcome === "not_configured") {
            console.warn(`[feedback] SMTP não configurado. Feedback ${id} salvo só no banco.`);
        }
    } catch (err) {
        console.error(`[feedback] Falha ao enviar o feedback ${id} por e-mail: ${err instanceof Error ? err.message : "erro desconhecido"}`);
    }
}

export const feedbackService = {
    async submit(
        psychologist: { id: string; name: string; email: string },
        data: { message: string; page: string; category: string; screenshotBase64?: string }
    ) {
        const id = randomUUID();
        await db.transaction(async (tx) => {
            await tx.select({ id: user.id }).from(user).where(eq(user.id, psychologist.id)).for("no key update");
            const [recent] = await tx
                .select({ total: count() })
                .from(feedback)
                .where(
                    and(
                        eq(feedback.psychologistId, psychologist.id),
                        gte(feedback.createdAt, new Date(Date.now() - DAY_MS))
                    )
                );
            if (recent.total >= MAX_FEEDBACK_PER_DAY) {
                throw new TRPCError({ code: "TOO_MANY_REQUESTS", message: t("rateLimit.feedback") });
            }
            await tx.insert(feedback).values({
                id,
                psychologistId: psychologist.id,
                message: data.message,
                page: data.page,
                category: data.category,
                screenshotBase64: data.screenshotBase64 ?? null,
            });
        });

        void notifyByEmail(id, { ...data, userName: psychologist.name, userEmail: psychologist.email });
    },
};
