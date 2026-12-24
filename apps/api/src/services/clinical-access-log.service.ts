import { and, desc, eq, lt, or } from "drizzle-orm";
import { db } from "../db";
import { clinicalAccessLog, clinicalRecord, document, type ClinicalResourceType, type RecordRequester } from "../db/schema";
import { AccessThrottle } from "../lib/access-log";
import { decryptField } from "../lib/encryption";

export const CLINICAL_ACCESS_PAGE_SIZE = 30;

const THROTTLE_PRUNE_SIZE = 10_000;

export interface OpenedResource {
    sessionId: string;
    psychologistId: string;
    patientId: string | null | undefined;
    resourceType: ClinicalResourceType;
    resourceId: string;
    now?: Date;
}

export interface IssuedRecord {
    psychologistId: string;
    patientId: string;
    requester: RecordRequester;
    requestedOn: string;
    periodFrom: string | null;
    periodTo: string | null;
    action: "emitiu" | "emissao_falhou";
    now: Date;
}

export interface AccessLogCursor {
    createdAt: Date;
    id: string;
}

const throttle = new AccessThrottle();

export const clinicalAccessLogService = {
    async write(row: typeof clinicalAccessLog.$inferInsert) {
        await db.insert(clinicalAccessLog).values(row);
    },

    async recordOpen({ sessionId, psychologistId, patientId, resourceType, resourceId, now = new Date() }: OpenedResource) {
        if (!patientId) return;
        const key = `${sessionId}:${patientId}:${resourceType}:${resourceId}`;
        if (throttle.size > THROTTLE_PRUNE_SIZE) throttle.prune(now);
        if (!throttle.shouldRecord(key, now)) return;
        try {
            await clinicalAccessLogService.write({
                id: crypto.randomUUID(),
                psychologistId,
                patientId,
                resourceType,
                resourceId,
                action: "abriu",
                createdAt: now,
            });
        } catch (err) {
            throttle.forget(key);
            const code = (err as { cause?: { code?: string } } | null)?.cause?.code ?? "sem código";
            console.error(`[acesso-ao-prontuario] Falha ao gravar a abertura de ${resourceType} ${resourceId} (${code})`);
        }
    },

    async recordIssue({ now, ...issue }: IssuedRecord) {
        await clinicalAccessLogService.write({
            ...issue,
            id: crypto.randomUUID(),
            resourceType: "prontuario",
            resourceId: issue.patientId,
            createdAt: now,
        });
    },

    async list(psychologistId: string, patientId: string, cursor?: AccessLogCursor | null) {
        const rows = await db
            .select({
                id: clinicalAccessLog.id,
                resourceType: clinicalAccessLog.resourceType,
                action: clinicalAccessLog.action,
                requester: clinicalAccessLog.requester,
                requestedOn: clinicalAccessLog.requestedOn,
                periodFrom: clinicalAccessLog.periodFrom,
                periodTo: clinicalAccessLog.periodTo,
                createdAt: clinicalAccessLog.createdAt,
                recordTitle: clinicalRecord.title,
                documentTitle: document.title,
            })
            .from(clinicalAccessLog)
            .leftJoin(
                clinicalRecord,
                and(
                    eq(clinicalAccessLog.resourceType, "prontuario"),
                    eq(clinicalRecord.id, clinicalAccessLog.resourceId),
                    eq(clinicalRecord.psychologistId, psychologistId),
                    eq(clinicalRecord.patientId, clinicalAccessLog.patientId)
                )
            )
            .leftJoin(
                document,
                and(
                    eq(clinicalAccessLog.resourceType, "documento"),
                    eq(document.id, clinicalAccessLog.resourceId),
                    eq(document.psychologistId, psychologistId),
                    eq(document.patientId, clinicalAccessLog.patientId)
                )
            )
            .where(
                and(
                    eq(clinicalAccessLog.psychologistId, psychologistId),
                    eq(clinicalAccessLog.patientId, patientId),
                    cursor
                        ? or(
                              lt(clinicalAccessLog.createdAt, cursor.createdAt),
                              and(eq(clinicalAccessLog.createdAt, cursor.createdAt), lt(clinicalAccessLog.id, cursor.id))
                          )
                        : undefined
                )
            )
            .orderBy(desc(clinicalAccessLog.createdAt), desc(clinicalAccessLog.id))
            .limit(CLINICAL_ACCESS_PAGE_SIZE + 1);

        const page = rows.slice(0, CLINICAL_ACCESS_PAGE_SIZE);
        const last = page.at(-1);
        return {
            items: page.map(({ recordTitle, documentTitle, ...row }) => {
                const title = recordTitle ?? documentTitle;
                return { ...row, title: decryptField(title) ?? title };
            }),
            nextCursor: rows.length > page.length && last ? { createdAt: last.createdAt, id: last.id } : null,
        };
    },
};
