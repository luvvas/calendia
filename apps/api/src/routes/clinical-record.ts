import { z } from "zod";
import { router, protectedProcedure } from "../trpc/index";
import type { Context } from "../trpc/context";
import { clinicalRecordService } from "../services/clinical-record.service";
import { TRPCError } from "@trpc/server";
import { clinicalAccessLogService } from "../services/clinical-access-log.service";
import { storageService } from "../services/storage.service";
import { isOwnStorageKey } from "../utils/storage.utils";
import { isSafeDocumentUrl, optionalHttpUrl } from "../utils/url.utils";
import { assertAppointmentOwnership } from "../lib/ownership";
import { t } from "../i18n";

const MAX_RECORD_TEXT = 100_000;

function assertStorageKeyOwnership(psychologistId: string, storageKey: string | null | undefined) {
    if (storageKey && !isOwnStorageKey(psychologistId, storageKey)) {
        throw new TRPCError({ code: "FORBIDDEN", message: t("notFound.file") });
    }
}

function recordOpen(session: NonNullable<Context["session"]>, record: { id: string; patientId: string }) {
    return clinicalAccessLogService.recordOpen({
        sessionId: session.session.id,
        psychologistId: session.user.id,
        patientId: record.patientId,
        resourceType: "prontuario",
        resourceId: record.id,
    });
}

export const clinicalRecordRouter = router({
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
            const record = await clinicalRecordService.getById(ctx.session.user.id, input.id);
            if (!record) return null;

            if (record.storageKey) {
                assertStorageKeyOwnership(ctx.session.user.id, record.storageKey);
                const url = await storageService.createReadUrl(record.storageKey, ctx.session.user.id);
                await recordOpen(ctx.session, record);
                return { url };
            }

            const url = record.fileUrl && isSafeDocumentUrl(record.fileUrl) ? record.fileUrl : null;
            if (url) {
                await recordOpen(ctx.session, record);
            }
            return { url };
        }),

    list: protectedProcedure
        .input(
            z.object({
                patientId: z.string().optional(),
            }).optional()
        )
        .query(async ({ ctx, input }) => {
            return clinicalRecordService.listSummaries(ctx.session.user.id, input);
        }),

    getById: protectedProcedure
        .input(z.object({ id: z.string().min(1) }))
        .query(async ({ ctx, input }) => {
            const record = await clinicalRecordService.getById(ctx.session.user.id, input.id);
            if (!record) return null;
            await recordOpen(ctx.session, record);
            return record;
        }),

    create: protectedProcedure
        .input(
            z.object({
                title: z.string().min(1),
                patientId: z.string().min(1),
                category: z.string().optional(),
                textContent: z.string().max(MAX_RECORD_TEXT).optional(),
                fileUrl: optionalHttpUrl,
                storageKey: z.string().optional(),
                fileName: z.string().optional(),
                mimeType: z.string().optional(),
                fileSize: z.number().int().positive().optional(),
                dateOfService: z.date().optional(),
                appointmentId: z.string().optional(),
            })
        )
        .mutation(async ({ ctx, input }) => {
            assertStorageKeyOwnership(ctx.session.user.id, input.storageKey);
            if (input.appointmentId) await assertAppointmentOwnership(input.appointmentId, ctx.session.user.id);
            try {
                return await clinicalRecordService.create(ctx.session.user.id, input);
            } catch (err: any) {
                throw new TRPCError({ code: "FORBIDDEN", message: err.message });
            }
        }),

    update: protectedProcedure
        .input(
            z.object({
                id: z.string().min(1),
                title: z.string().optional(),
                category: z.string().optional(),
                textContent: z.string().max(MAX_RECORD_TEXT).optional(),
                fileUrl: optionalHttpUrl,
                storageKey: z.string().optional(),
                fileName: z.string().optional(),
                mimeType: z.string().optional(),
                fileSize: z.number().int().positive().optional(),
                dateOfService: z.date().optional(),
                removeFile: z.boolean().optional(),
            })
        )
        .mutation(async ({ ctx, input }) => {
            const { id, ...data } = input;
            assertStorageKeyOwnership(ctx.session.user.id, data.storageKey);
            try {
                return await clinicalRecordService.update(ctx.session.user.id, id, data);
            } catch (err: any) {
                if (err instanceof TRPCError) throw err;
                throw new TRPCError({
                    code: "FORBIDDEN",
                    message: err.message,
                });
            }
        }),

    finalize: protectedProcedure
        .input(z.object({ id: z.string().min(1) }))
        .mutation(async ({ ctx, input }) => {
            try {
                return await clinicalRecordService.finalize(ctx.session.user.id, input.id);
            } catch (err: any) {
                if (err instanceof TRPCError) throw err;
                throw new TRPCError({
                    code: "NOT_FOUND",
                    message: err.message,
                });
            }
        }),

    delete: protectedProcedure
        .input(z.object({ id: z.string().min(1) }))
        .mutation(async ({ ctx, input }) => {
            try {
                return await clinicalRecordService.delete(ctx.session.user.id, input.id);
            } catch (err: any) {
                if (err instanceof TRPCError) throw err;
                throw new TRPCError({
                    code: "FORBIDDEN",
                    message: err.message,
                });
            }
        }),
});
