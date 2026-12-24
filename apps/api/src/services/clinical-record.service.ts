import { db } from "../db";
import { clinicalRecord, patient } from "../db/schema";
import { TRPCError } from "@trpc/server";
import { eq, and, desc, sql } from "drizzle-orm";
import { randomUUID } from "crypto";
import { encryptField, decryptField, isCiphertext } from "../lib/encryption";
import { deleteReplacedFile, deleteUnusedFile, type Transaction } from "./replaced-file";
import { t } from "../i18n";

const NO_FILE = { fileUrl: null, storageKey: null, fileName: null, mimeType: null, fileSize: null };

const ownedRecord = (psychologistId: string, id: string) =>
    and(eq(clinicalRecord.id, id), eq(clinicalRecord.psychologistId, psychologistId));

const isUnreadable = (...stored: (string | null)[]) =>
    stored.some((value) => !!value && isCiphertext(value) && decryptField(value) === value);

function assertReadable(record: { title: string; textContent: string | null }) {
    if (isUnreadable(record.title, record.textContent)) {
        throw new TRPCError({ code: "PRECONDITION_FAILED", message: t("record.unreadable") });
    }
}

async function deleteRecordFile(tx: Transaction, psychologistId: string, storageKey: string) {
    try {
        await deleteUnusedFile(tx, psychologistId, storageKey);
    } catch (cause) {
        console.error(`[prontuario] O arquivo não foi apagado do armazenamento: ${storageKey}`, cause);
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: t("record.fileDeleteFailed"), cause });
    }
}

async function lockRecord(tx: Transaction, psychologistId: string, id: string) {
    const [record] = await tx
        .select({
            status: clinicalRecord.status,
            title: clinicalRecord.title,
            storageKey: clinicalRecord.storageKey,
            fileUrl: clinicalRecord.fileUrl,
            textContent: clinicalRecord.textContent,
        })
        .from(clinicalRecord)
        .where(ownedRecord(psychologistId, id))
        .for("update");
    if (!record) throw new Error(t("notFound.record"));
    return record;
}

export const clinicalRecordService = {
    async list(psychologistId: string, filters?: { patientId?: string }) {
        let conditions = eq(clinicalRecord.psychologistId, psychologistId);

        if (filters?.patientId) {
            conditions = and(conditions, eq(clinicalRecord.patientId, filters.patientId)) as any;
        }

        const rows = await db
            .select()
            .from(clinicalRecord)
            .where(conditions)
            .orderBy(desc(clinicalRecord.dateOfService), desc(clinicalRecord.createdAt));

        return rows.map((r) => ({
            ...r,
            title: decryptField(r.title) ?? r.title,
            textContent: decryptField(r.textContent),
        }));
    },

    async listSummaries(psychologistId: string, filters?: { patientId?: string }) {
        const rows = await db
            .select({
                id: clinicalRecord.id,
                title: clinicalRecord.title,
                category: clinicalRecord.category,
                patientId: clinicalRecord.patientId,
                status: clinicalRecord.status,
                dateOfService: clinicalRecord.dateOfService,
                hasText: sql<boolean>`(coalesce(${clinicalRecord.textContent}, '') <> '')`,
                hasFile: sql<boolean>`(${clinicalRecord.storageKey} is not null or coalesce(${clinicalRecord.fileUrl}, '') <> '')`,
            })
            .from(clinicalRecord)
            .where(
                and(
                    eq(clinicalRecord.psychologistId, psychologistId),
                    filters?.patientId ? eq(clinicalRecord.patientId, filters.patientId) : undefined
                )
            )
            .orderBy(desc(clinicalRecord.dateOfService), desc(clinicalRecord.createdAt));

        return rows.map((r) => ({ ...r, title: decryptField(r.title) ?? r.title }));
    },

    async getById(psychologistId: string, id: string) {
        const [record] = await db
            .select()
            .from(clinicalRecord)
            .where(and(eq(clinicalRecord.id, id), eq(clinicalRecord.psychologistId, psychologistId)));

        if (!record) return null;
        return {
            ...record,
            title: decryptField(record.title) ?? record.title,
            textContent: decryptField(record.textContent),
            isUnreadable: isUnreadable(record.title, record.textContent),
        };
    },

    async create(
        psychologistId: string,
        data: {
            title: string;
            patientId: string;
            category?: string;
            textContent?: string;
            fileUrl?: string;
            storageKey?: string;
            fileName?: string;
            mimeType?: string;
            fileSize?: number;
            dateOfService?: Date;
            appointmentId?: string;
        }
    ) {
        const [ownedPatient] = await db
            .select({ id: patient.id })
            .from(patient)
            .where(and(eq(patient.id, data.patientId), eq(patient.psychologistId, psychologistId)))
            .limit(1);

        if (!ownedPatient) {
            throw new Error(t("notFound.patient"));
        }

        const id = randomUUID();
        await db.insert(clinicalRecord).values({
            id,
            psychologistId,
            patientId: data.patientId,
            title: encryptField(data.title) ?? data.title,
            category: data.category || "evolucao",
            textContent: encryptField(data.textContent),
            fileUrl: data.fileUrl,
            storageKey: data.storageKey,
            fileName: data.fileName,
            mimeType: data.mimeType,
            fileSize: data.fileSize,
            dateOfService: data.dateOfService || new Date(),
            appointmentId: data.appointmentId || null,
            status: "draft",
        });

        return { id, success: true };
    },

    async update(
        psychologistId: string,
        id: string,
        { removeFile, ...data }: {
            title?: string;
            category?: string;
            textContent?: string;
            fileUrl?: string;
            storageKey?: string;
            fileName?: string;
            mimeType?: string;
            fileSize?: number;
            dateOfService?: Date;
            removeFile?: boolean;
        }
    ) {
        const previousKey = await db.transaction(async (tx) => {
            const record = await lockRecord(tx, psychologistId, id);
            if (record.status === "finalized") throw new Error(t("record.finalizedUpdate"));
            assertReadable(record);

            await tx
                .update(clinicalRecord)
                .set({
                    ...data,
                    ...(data.title !== undefined && { title: encryptField(data.title) ?? data.title }),
                    ...(data.textContent !== undefined && { textContent: encryptField(data.textContent) }),
                    ...(data.storageKey && { fileUrl: null }),
                    ...(removeFile && !data.storageKey && NO_FILE),
                    updatedAt: new Date(),
                })
                .where(ownedRecord(psychologistId, id));
            if (removeFile && !data.storageKey && record.storageKey) {
                await deleteRecordFile(tx, psychologistId, record.storageKey);
            }
            return record.storageKey;
        });

        if (previousKey && data.storageKey && data.storageKey !== previousKey) {
            await deleteReplacedFile(psychologistId, previousKey, data.storageKey);
        }
        return { success: true };
    },

    async finalize(psychologistId: string, id: string) {
        await db.transaction(async (tx) => {
            const record = await lockRecord(tx, psychologistId, id);
            if (record.status === "finalized") return;
            assertReadable(record);
            if (!record.storageKey && !record.fileUrl && !decryptField(record.textContent)?.trim()) {
                throw new TRPCError({ code: "BAD_REQUEST", message: t("record.emptyFinalize") });
            }

            const now = new Date();
            await tx
                .update(clinicalRecord)
                .set({ status: "finalized", lockedAt: now, updatedAt: now })
                .where(ownedRecord(psychologistId, id));
        });
        return { success: true };
    },

    async delete(psychologistId: string, id: string) {
        await db.transaction(async (tx) => {
            const record = await lockRecord(tx, psychologistId, id);
            if (record.status === "finalized") throw new Error(t("record.finalizedDelete"));
            await tx.delete(clinicalRecord).where(ownedRecord(psychologistId, id));
            if (record.storageKey) await deleteRecordFile(tx, psychologistId, record.storageKey);
        });
        return { success: true };
    },
};
