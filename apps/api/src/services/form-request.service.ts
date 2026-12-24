import { TRPCError } from "@trpc/server";
import { createHash, randomBytes } from "crypto";
import { and, desc, eq, gt, isNull, sql } from "drizzle-orm";
import { db } from "../db";
import { formRequest, user } from "../db/schema";
import { t } from "../i18n";
import { decrypt, encrypt } from "../lib/encryption";
import { checkAnswers, type FormAnswers } from "../lib/form-questions";
import { featureFlagService } from "./feature-flag.service";
import { formService } from "./form.service";

const LINK_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export type FormRequestStatus = "aguardando" | "respondido" | "expirado";

const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

function newLink() {
    const token = randomBytes(24).toString("base64url");
    return { token, tokenHash: hashToken(token), expiresAt: new Date(Date.now() + LINK_TTL_MS) };
}

function statusOf({ answeredAt, expiresAt }: { answeredAt: Date | null; expiresAt: Date }): FormRequestStatus {
    if (answeredAt) return "respondido";
    return expiresAt <= new Date() ? "expirado" : "aguardando";
}

const readAnswers = (answers: string | null): FormAnswers | null => (answers === null ? null : JSON.parse(decrypt(answers)));

const invalidLink = () => new TRPCError({ code: "NOT_FOUND", message: "Link inválido ou não encontrado." });
const answeredLink = () => new TRPCError({ code: "PRECONDITION_FAILED", message: "Este formulário já foi respondido." });
const expiredLink = () =>
    new TRPCError({ code: "PRECONDITION_FAILED", message: "Este link expirou. Peça um novo para quem enviou." });

async function findOpen(token: string) {
    const [request] = await db
        .select({
            id: formRequest.id,
            psychologistId: formRequest.psychologistId,
            psychologistName: user.name,
            snapshot: formRequest.snapshot,
            expiresAt: formRequest.expiresAt,
            answeredAt: formRequest.answeredAt,
        })
        .from(formRequest)
        .innerJoin(user, eq(formRequest.psychologistId, user.id))
        .where(eq(formRequest.tokenHash, hashToken(token)))
        .limit(1);
    if (!request || !(await featureFlagService.isEnabled("formularios", request.psychologistId))) throw invalidLink();
    const status = statusOf(request);
    if (status === "respondido") throw answeredLink();
    if (status === "expirado") throw expiredLink();
    return request;
}

export const formRequestService = {
    async create(psychologistId: string, { formId, patientId }: { formId: string; patientId: string }) {
        const { title, questions, archivedAt } = await formService.getById(psychologistId, formId);
        if (archivedAt) throw new TRPCError({ code: "PRECONDITION_FAILED", message: t("form.archived") });
        const id = crypto.randomUUID();
        const { token, tokenHash, expiresAt } = newLink();
        await db
            .insert(formRequest)
            .values({ id, psychologistId, patientId, formId, snapshot: { title, questions }, tokenHash, expiresAt });
        return { id, token, expiresAt };
    },

    async renewLink(psychologistId: string, id: string) {
        const { token, tokenHash, expiresAt } = newLink();
        const owned = and(eq(formRequest.id, id), eq(formRequest.psychologistId, psychologistId));
        const updated = await db
            .update(formRequest)
            .set({ tokenHash, expiresAt })
            .where(and(owned, isNull(formRequest.answeredAt)))
            .returning({ id: formRequest.id });
        if (updated.length === 0) {
            const [existing] = await db.select({ id: formRequest.id }).from(formRequest).where(owned).limit(1);
            throw existing
                ? new TRPCError({ code: "PRECONDITION_FAILED", message: t("form.alreadyAnswered") })
                : new TRPCError({ code: "NOT_FOUND", message: t("notFound.formRequest") });
        }
        return { id, token, expiresAt };
    },

    async listByPatient(psychologistId: string, patientId: string) {
        const rows = await db
            .select({
                id: formRequest.id,
                title: sql<string>`${formRequest.snapshot}->>'title'`,
                createdAt: formRequest.createdAt,
                expiresAt: formRequest.expiresAt,
                answeredAt: formRequest.answeredAt,
            })
            .from(formRequest)
            .where(and(eq(formRequest.psychologistId, psychologistId), eq(formRequest.patientId, patientId)))
            .orderBy(desc(formRequest.createdAt), desc(formRequest.id));
        return rows.map((row) => ({ ...row, status: statusOf(row) }));
    },

    async getById(psychologistId: string, id: string) {
        const [row] = await db
            .select({
                id: formRequest.id,
                patientId: formRequest.patientId,
                snapshot: formRequest.snapshot,
                answers: formRequest.answers,
                createdAt: formRequest.createdAt,
                expiresAt: formRequest.expiresAt,
                answeredAt: formRequest.answeredAt,
            })
            .from(formRequest)
            .where(and(eq(formRequest.id, id), eq(formRequest.psychologistId, psychologistId)))
            .limit(1);
        if (!row) throw new TRPCError({ code: "NOT_FOUND", message: t("notFound.formRequest") });
        const { snapshot, answers, ...rest } = row;
        return { ...rest, ...snapshot, status: statusOf(row), answers: readAnswers(answers) };
    },

    async open(token: string) {
        const { psychologistName, snapshot } = await findOpen(token);
        return { psychologistName, title: snapshot.title, questions: snapshot.questions };
    },

    async answer(token: string, answers: FormAnswers) {
        const { id, snapshot } = await findOpen(token);
        const accepted = checkAnswers(snapshot.questions, answers);
        if (!accepted) {
            throw new TRPCError({ code: "BAD_REQUEST", message: "Confira as respostas e tente enviar de novo." });
        }
        const now = new Date();
        const saved = await db
            .update(formRequest)
            .set({ answers: encrypt(JSON.stringify(accepted)), answeredAt: now })
            .where(
                and(
                    eq(formRequest.id, id),
                    eq(formRequest.tokenHash, hashToken(token)),
                    isNull(formRequest.answeredAt),
                    gt(formRequest.expiresAt, now)
                )
            )
            .returning({ id: formRequest.id });
        if (saved.length === 0) {
            await findOpen(token);
            throw invalidLink();
        }
        return { success: true };
    },

    async exportForPsychologist(psychologistId: string) {
        const rows = await db
            .select({
                id: formRequest.id,
                patientId: formRequest.patientId,
                formId: formRequest.formId,
                snapshot: formRequest.snapshot,
                answers: formRequest.answers,
                createdAt: formRequest.createdAt,
                expiresAt: formRequest.expiresAt,
                answeredAt: formRequest.answeredAt,
            })
            .from(formRequest)
            .where(eq(formRequest.psychologistId, psychologistId))
            .orderBy(desc(formRequest.createdAt));
        return rows.map(({ snapshot, answers, ...row }) => {
            const { title, questions } = snapshot;
            try {
                return { ...row, title, questions, answers: readAnswers(answers) };
            } catch {
                console.error(`[formularios] A resposta do envio ${row.id} não pôde ser lida na exportação.`);
                return { ...row, title, questions, answers: null, answersUnavailable: true };
            }
        });
    },
};
