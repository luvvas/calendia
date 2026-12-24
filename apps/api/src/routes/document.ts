import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { router, protectedProcedure } from "../trpc/index";
import type { Context } from "../trpc/context";
import { documentService } from "../services/document.service";
import { clinicalAccessLogService } from "../services/clinical-access-log.service";
import { storageService } from "../services/storage.service";
import { isOwnStorageKey } from "../utils/storage.utils";
import { isSafeDocumentUrl } from "../utils/url.utils";
import { assertPatientOwnership } from "../lib/ownership";
import { t } from "../i18n";

function assertStorageKeyOwnership(psychologistId: string, storageKey: string | null | undefined) {
    if (storageKey && !isOwnStorageKey(psychologistId, storageKey)) {
        throw new TRPCError({ code: "FORBIDDEN", message: t("notFound.file") });
    }
}

function recordOpen(session: NonNullable<Context["session"]>, doc: { id: string; patientId: string | null }) {
    return clinicalAccessLogService.recordOpen({
        sessionId: session.session.id,
        psychologistId: session.user.id,
        patientId: doc.patientId,
        resourceType: "documento",
        resourceId: doc.id,
    });
}

export const documentRouter = router({
    prepareUpload: protectedProcedure
        .input(
            z.object({
                fileName: z.string().min(1),
                contentType: z.literal("application/pdf"),
                fileSize: z.number().int().positive().max(10 * 1024 * 1024),
            })
        )
        .mutation(async ({ ctx, input }) => {
            return storageService.createUploadTarget(ctx.session.user.id, input);
        }),

    getDownloadUrl: protectedProcedure
        .input(z.object({ id: z.string().min(1) }))
        .query(async ({ ctx, input }) => {
            const doc = await documentService.getById(ctx.session.user.id, input.id);
            if (!doc) return null;

            if (doc.storageKey) {
                assertStorageKeyOwnership(ctx.session.user.id, doc.storageKey);
                const url = await storageService.createReadUrl(doc.storageKey, ctx.session.user.id);
                await recordOpen(ctx.session, doc);
                return { url };
            }

            const url = doc.content && isSafeDocumentUrl(doc.content) ? doc.content : null;
            if (url) {
                await recordOpen(ctx.session, doc);
            }
            return { url };
        }),

    list: protectedProcedure
        .input(
            z.object({
                patientId: z.string().optional(),
                isTemplate: z.boolean().optional(),
            }).optional()
        )
        .query(async ({ ctx, input }) => {
            return documentService.listSummaries(ctx.session.user.id, input);
        }),

    getById: protectedProcedure
        .input(z.object({ id: z.string().min(1) }))
        .query(async ({ ctx, input }) => {
            const doc = await documentService.getById(ctx.session.user.id, input.id);
            if (!doc) return null;
            await recordOpen(ctx.session, doc);
            return doc;
        }),

    create: protectedProcedure
        .input(
            z.object({
                title: z.string().min(1),
                content: z.string().optional(),
                storageKey: z.string().optional(),
                fileName: z.string().optional(),
                mimeType: z.string().optional(),
                fileSize: z.number().int().positive().optional(),
                type: z.string().optional(),
                category: z.string().optional(),
                isTemplate: z.boolean().optional(),
                patientId: z.string().optional().nullable(),
            })
        )
        .mutation(async ({ ctx, input }) => {
            assertStorageKeyOwnership(ctx.session.user.id, input.storageKey);
            if (input.patientId) await assertPatientOwnership(input.patientId, ctx.session.user.id);
            return documentService.create(ctx.session.user.id, {
                ...input,
                patientId: input.patientId ?? undefined
            });
        }),

    update: protectedProcedure
        .input(
            z.object({
                id: z.string().min(1),
                title: z.string().optional(),
                content: z.string().optional(),
                storageKey: z.string().optional(),
                fileName: z.string().optional(),
                mimeType: z.string().optional(),
                fileSize: z.number().int().positive().optional(),
                type: z.string().optional(),
                category: z.string().optional(),
                isTemplate: z.boolean().optional(),
                patientId: z.string().optional().nullable(),
            })
        )
        .mutation(async ({ ctx, input }) => {
            const { id, ...data } = input;
            assertStorageKeyOwnership(ctx.session.user.id, data.storageKey);
            if (data.patientId) await assertPatientOwnership(data.patientId, ctx.session.user.id);
            try {
                return await documentService.update(ctx.session.user.id, id, {
                    ...data,
                    patientId: data.patientId ?? undefined,
                });
            } catch (err: any) {
                throw new TRPCError({ code: "NOT_FOUND", message: err.message });
            }
        }),

    delete: protectedProcedure
        .input(z.object({ id: z.string().min(1) }))
        .mutation(async ({ ctx, input }) => {
            try {
                return await documentService.delete(ctx.session.user.id, input.id);
            } catch (err: any) {
                throw new TRPCError({ code: "NOT_FOUND", message: err.message });
            }
        }),
});
