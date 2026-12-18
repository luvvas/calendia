import { betterAuth } from "better-auth";
import { APIError, createAuthMiddleware, getSessionFromCtx, isAPIError } from "better-auth/api";
import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import { db } from "../db";
import * as schema from "../db/schema";
import { emailService } from "../services/email.service";
import { betaInviteService } from "../services/beta-invite.service";
import { accessLogService } from "../services/access-log.service";

type HookContext = { headers?: Headers; request?: Request; path?: string } | null | undefined;

const EMAIL_VERIFICATION_TTL_SECONDS = 60 * 60;

function requestHeaders(context: HookContext) {
    return context?.headers ?? context?.request?.headers ?? null;
}

export const auth = betterAuth({
    database: drizzleAdapter(db, {
        provider: "pg",
        schema: {
            ...schema,
        },
    }),
    emailAndPassword: {
        enabled: true,
        sendResetPassword: async ({ user, url }) => {
            await emailService.sendPasswordReset(user.email, url);
        },
    },
    emailVerification: {
        expiresIn: EMAIL_VERIFICATION_TTL_SECONDS,
        sendVerificationEmail: async ({ user, url }) => {
            await emailService.sendEmailChangeVerification(user.email, url);
        },
    },
    disabledPaths: ["/send-verification-email"],
    databaseHooks: {
        user: {
            create: {
                before: async (user) => {
                    if (betaInviteService.isRequired() && !(await betaInviteService.isInvited(user.email))) {
                        throw new APIError("FORBIDDEN", {
                            code: "BETA_INVITE_REQUIRED",
                            message:
                                "O cadastro está liberado só para convidados do beta. Use o mesmo e-mail que você informou no formulário de inscrição.",
                        });
                    }
                },
            },
        },
        session: {
            create: {
                after: async (session, context) => {
                    await accessLogService.recordLogin({
                        sessionId: session.id,
                        userId: session.userId,
                        headers: requestHeaders(context),
                    });
                },
            },
            delete: {
                after: async (session, context) => {
                    if (context?.path !== "/sign-out") return;
                    await accessLogService.recordLogout({
                        sessionId: session.id,
                        userId: session.userId,
                        headers: requestHeaders(context),
                    });
                },
            },
        },
    },
    hooks: {
        before: createAuthMiddleware(async (ctx) => {
            if (ctx.path !== "/change-email") return;
            const body = ctx.body as { currentPassword?: unknown } | undefined;
            const currentPassword = typeof body?.currentPassword === "string" ? body.currentPassword : "";
            const session = await getSessionFromCtx(ctx);
            if (!session) throw new APIError("UNAUTHORIZED");
            const account = await ctx.context.internalAdapter.findCredentialAccount(session.user.id);
            const valid =
                !!currentPassword &&
                !!account?.password &&
                (await ctx.context.password.verify({ hash: account.password, password: currentPassword }));
            if (!valid) {
                throw new APIError("BAD_REQUEST", { code: "INVALID_PASSWORD", message: "A senha atual está incorreta." });
            }
            const newEmail = (ctx.body as { newEmail?: unknown } | undefined)?.newEmail;
            if (
                typeof newEmail === "string" &&
                newEmail.trim().toLowerCase() !== session.user.email &&
                (await ctx.context.internalAdapter.findUserByEmail(newEmail.trim().toLowerCase()))
            ) {
                throw new APIError("BAD_REQUEST", {
                    code: "EMAIL_IN_USE",
                    message: "Este e-mail já é usado por outra conta na Calendia.",
                });
            }
        }),
        after: createAuthMiddleware(async (ctx) => {
            if (ctx.path === "/sign-in/email" && isAPIError(ctx.context.returned)) {
                const body = ctx.body as { email?: unknown } | undefined;
                await accessLogService.recordFailedLogin(body?.email, requestHeaders(ctx));
                return;
            }
            if (ctx.path === "/change-email" && !isAPIError(ctx.context.returned)) {
                const session = await getSessionFromCtx(ctx);
                const body = ctx.body as { newEmail?: unknown } | undefined;
                const newEmail = typeof body?.newEmail === "string" ? body.newEmail.trim().toLowerCase() : "";
                if (!session || !newEmail || newEmail === session.user.email) return;
                try {
                    await emailService.sendEmailChangeNotice(session.user.email, newEmail);
                } catch (err) {
                    console.error(`[email] Falha ao avisar o e-mail atual sobre a troca: ${err instanceof Error ? err.message : String(err)}`);
                }
            }
        }),
    },
    user: {
        additionalFields: {
            phone: {
                type: "string",
                required: false,
            },
            crp: {
                type: "string",
                required: false,
            },
            city: {
                type: "string",
                required: false,
            },
            consentedAt: {
                type: "string",
                required: false,
            },
            consentVersion: {
                type: "string",
                required: false,
            },
        },
        changeEmail: {
            enabled: true,
        },
    },
    trustedOrigins: [
        ...(process.env.NODE_ENV === "production" ? [] : ["http://localhost:5173", "http://localhost:3000"]),
        process.env.BETTER_AUTH_URL || "",
    ].filter(Boolean),
    advanced: {
        useSecureCookies: process.env.NODE_ENV === "production",
    },
    defaultCookieAttributes: {
        sameSite: "lax",
    },
});
