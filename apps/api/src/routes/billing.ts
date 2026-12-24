import { z } from "zod";
import { router, flaggedProcedure } from "../trpc/index";
import { patientCommands } from "../cqrs/patient/patient.commands";
import { billingService } from "../services/billing.service";
import { assertPatientOwnership } from "../lib/ownership";
import { PAYMENT_METHODS } from "../db/schema";
import { t } from "../i18n";

const sessionsInput = z.object({
    patientId: z.string().min(1),
    appointmentIds: z.array(z.string().min(1)).min(1, { error: () => t("billing.selectCharge") }).max(1000),
});

const billingProcedure = flaggedProcedure("pagamentos");

export const billingRouter = router({
    summary: billingProcedure.query(async ({ ctx }) => {
        return billingService.summary(ctx.session.user.id);
    }),

    receivables: billingProcedure.query(async ({ ctx }) => {
        return billingService.receivables(ctx.session.user.id);
    }),

    uncharged: billingProcedure.query(async ({ ctx }) => {
        return billingService.uncharged(ctx.session.user.id);
    }),

    chargeSessions: billingProcedure
        .input(sessionsInput.extend({ valorSessao: z.number().positive().max(99_999_999).optional() }))
        .mutation(async ({ ctx, input }) => {
            const psychologistId = ctx.session.user.id;
            await assertPatientOwnership(input.patientId, psychologistId);
            if (input.valorSessao !== undefined) {
                await patientCommands.setSessionPrice({ id: input.patientId, psychologistId, valorSessao: input.valorSessao });
            }
            return billingService.settleUncharged(psychologistId, input, "open");
        }),

    waiveSessions: billingProcedure
        .input(sessionsInput)
        .mutation(async ({ ctx, input }) => {
            await assertPatientOwnership(input.patientId, ctx.session.user.id);
            return billingService.settleUncharged(ctx.session.user.id, input, "waived");
        }),

    patientStatement: billingProcedure
        .input(z.object({ patientId: z.string().min(1) }))
        .query(async ({ ctx, input }) => {
            return billingService.patientStatement(ctx.session.user.id, input.patientId);
        }),

    registerPayment: billingProcedure
        .input(
            z.object({
                patientId: z.string().min(1),
                chargeIds: z.array(z.string().min(1)).min(1, { error: () => t("billing.selectCharge") }).max(200),
                paidAt: z.string().or(z.date()).transform((v) => new Date(v)),
                method: z.enum(PAYMENT_METHODS),
            })
        )
        .mutation(async ({ ctx, input }) => {
            await assertPatientOwnership(input.patientId, ctx.session.user.id);
            return billingService.registerPayment(ctx.session.user.id, input);
        }),

    undoPayment: billingProcedure
        .input(z.object({ paymentId: z.string().min(1) }))
        .mutation(async ({ ctx, input }) => {
            return billingService.undoPayment(ctx.session.user.id, input.paymentId);
        }),

    waiveCharge: billingProcedure
        .input(z.object({ chargeId: z.string().min(1) }))
        .mutation(async ({ ctx, input }) => {
            return billingService.waiveCharge(ctx.session.user.id, input.chargeId);
        }),
});
