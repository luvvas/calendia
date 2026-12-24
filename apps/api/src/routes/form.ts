import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { CallLimiter } from "../lib/call-limiter";
import { formAnswers, formInput } from "../lib/form-questions";
import { assertPatientOwnership } from "../lib/ownership";
import { formRequestService } from "../services/form-request.service";
import { formService } from "../services/form.service";
import { flaggedProcedure, publicProcedure, router } from "../trpc/index";

const PUBLIC_URL = process.env.PUBLIC_URL || "http://localhost:5173";

const byId = z.object({ id: z.string().min(1) });
const publicToken = z.string();

const formProcedure = flaggedProcedure("formularios");

export const PUBLIC_FORM_CALLS = 60;
const publicCalls = new CallLimiter(PUBLIC_FORM_CALLS, 10 * 60 * 1000);

const patientProcedure = publicProcedure.use(({ ctx, next }) => {
    if (!publicCalls.allow(ctx.ip ?? "unknown")) {
        throw new TRPCError({ code: "TOO_MANY_REQUESTS", message: "Muitas tentativas seguidas. Tente de novo em 10 minutos." });
    }
    return next();
});

const withUrl = ({ id, token, expiresAt }: { id: string; token: string; expiresAt: Date }) => ({
    id,
    url: `${PUBLIC_URL}/formulario/${token}`,
    expiresAt,
});

export const formRouter = router({
    list: formProcedure.query(({ ctx }) => formService.list(ctx.session.user.id)),

    getById: formProcedure.input(byId).query(({ ctx, input }) => formService.getById(ctx.session.user.id, input.id)),

    create: formProcedure.input(formInput).mutation(({ ctx, input }) => formService.create(ctx.session.user.id, input)),

    update: formProcedure
        .input(formInput.extend({ id: z.string().min(1) }))
        .mutation(({ ctx, input: { id, ...data } }) => formService.update(ctx.session.user.id, id, data)),

    duplicate: formProcedure.input(byId).mutation(({ ctx, input }) => formService.duplicate(ctx.session.user.id, input.id)),

    setArchived: formProcedure
        .input(z.object({ id: z.string().min(1), archived: z.boolean() }))
        .mutation(({ ctx, input }) => formService.setArchived(ctx.session.user.id, input.id, input.archived)),
});

export const formRequestRouter = router({
    create: formProcedure
        .input(z.object({ formId: z.string().min(1), patientId: z.string().min(1) }))
        .mutation(async ({ ctx, input }) => {
            await assertPatientOwnership(input.patientId, ctx.session.user.id);
            return withUrl(await formRequestService.create(ctx.session.user.id, input));
        }),

    renewLink: formProcedure
        .input(byId)
        .mutation(async ({ ctx, input }) => withUrl(await formRequestService.renewLink(ctx.session.user.id, input.id))),

    list: formProcedure
        .input(z.object({ patientId: z.string().min(1) }))
        .query(({ ctx, input }) => formRequestService.listByPatient(ctx.session.user.id, input.patientId)),

    getById: formProcedure
        .input(byId)
        .query(({ ctx, input }) => formRequestService.getById(ctx.session.user.id, input.id)),
});

export const publicFormRouter = router({
    open: patientProcedure
        .input(z.object({ token: publicToken }))
        .query(({ input }) => formRequestService.open(input.token)),

    answer: patientProcedure
        .input(z.object({ token: publicToken, answers: formAnswers }))
        .mutation(({ input }) => formRequestService.answer(input.token, input.answers)),
});
