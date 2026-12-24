import { TRPCError } from "@trpc/server";
import { and, desc, eq, sql } from "drizzle-orm";
import { db } from "../db";
import { form } from "../db/schema";
import { t } from "../i18n";
import type { FormInput } from "../lib/form-questions";

const COPY_TITLE_LIMIT = 180;

const notFound = () => new TRPCError({ code: "NOT_FOUND", message: t("notFound.form") });
const owned = (psychologistId: string, id: string) => and(eq(form.id, id), eq(form.psychologistId, psychologistId));

export const formService = {
    async list(psychologistId: string) {
        return db
            .select({
                id: form.id,
                title: form.title,
                questionCount: sql<number>`jsonb_array_length(${form.questions})`,
                archivedAt: form.archivedAt,
                updatedAt: form.updatedAt,
            })
            .from(form)
            .where(eq(form.psychologistId, psychologistId))
            .orderBy(desc(form.updatedAt), desc(form.id));
    },

    async getById(psychologistId: string, id: string) {
        const [row] = await db
            .select({ id: form.id, title: form.title, questions: form.questions, archivedAt: form.archivedAt })
            .from(form)
            .where(owned(psychologistId, id))
            .limit(1);
        if (!row) throw notFound();
        return row;
    },

    async create(psychologistId: string, { title, questions }: FormInput) {
        const id = crypto.randomUUID();
        await db.insert(form).values({ id, psychologistId, title, questions });
        return { id };
    },

    async update(psychologistId: string, id: string, { title, questions }: FormInput) {
        const updated = await db
            .update(form)
            .set({ title, questions, updatedAt: new Date() })
            .where(owned(psychologistId, id))
            .returning({ id: form.id });
        if (updated.length === 0) throw notFound();
        return { success: true };
    },

    async duplicate(psychologistId: string, id: string) {
        const { title, questions } = await formService.getById(psychologistId, id);
        return formService.create(psychologistId, {
            title: t("form.copyTitle", { title: title.slice(0, COPY_TITLE_LIMIT) }),
            questions,
        });
    },

    async setArchived(psychologistId: string, id: string, archived: boolean) {
        const updated = await db
            .update(form)
            .set({ archivedAt: archived ? new Date() : null })
            .where(owned(psychologistId, id))
            .returning({ id: form.id });
        if (updated.length === 0) throw notFound();
        return { success: true };
    },

    async exportForPsychologist(psychologistId: string) {
        return db
            .select({
                id: form.id,
                title: form.title,
                questions: form.questions,
                archivedAt: form.archivedAt,
                createdAt: form.createdAt,
                updatedAt: form.updatedAt,
            })
            .from(form)
            .where(eq(form.psychologistId, psychologistId))
            .orderBy(desc(form.createdAt));
    },
};
