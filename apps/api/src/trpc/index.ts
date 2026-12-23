import { initTRPC, TRPCError } from "@trpc/server";
import superjson from "superjson";
import type { Context } from "./context";
import { t } from "../i18n";
import { featureFlagService, type FeatureFlagKey } from "../services/feature-flag.service";

const trpc = initTRPC.context<Context>().create({
    transformer: superjson,
});

export const router = trpc.router;
export const publicProcedure = trpc.procedure;
export const createCallerFactory = trpc.createCallerFactory;

export const protectedProcedure = trpc.procedure.use(async ({ ctx, next }) => {
    if (!ctx.session) {
        throw new TRPCError({
            code: "UNAUTHORIZED",
            message: t("auth.required"),
        });
    }
    return next({
        ctx: {
            ...ctx,
            session: ctx.session,
        },
    });
});

export const flaggedProcedure = (key: FeatureFlagKey) =>
    protectedProcedure.use(async ({ ctx, next }) => {
        if (!(await featureFlagService.isEnabled(key, ctx.session.user.id))) {
            throw new TRPCError({
                code: "FORBIDDEN",
                message: t("auth.featureUnavailable"),
            });
        }
        return next();
    });
