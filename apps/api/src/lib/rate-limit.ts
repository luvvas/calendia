import type { Hono } from "hono";
import { rateLimiter } from "hono-rate-limiter";

export const clientIp = (header: (name: string) => string | null | undefined): string | null =>
    header("cf-connecting-ip") ??
    header("x-forwarded-for")?.split(",")[0].trim() ??
    header("x-real-ip") ??
    null;

export const getIp = (c: { req: { header: (name: string) => string | undefined } }) =>
    clientIp((name) => c.req.header(name)) ?? "unknown";

const rateLimited = (message: string) => ({ code: "RATE_LIMITED", message });

export function registerAuthRateLimiters(app: Hono) {
    const signInRateLimiter = rateLimiter({
        windowMs: 15 * 60 * 1000,
        limit: 10,
        keyGenerator: (c) => `sign-in:${getIp(c)}`,
        standardHeaders: "draft-6",
        message: rateLimited("Muitas tentativas de login. Tente novamente em 15 minutos."),
    });

    const passwordResetRateLimiter = rateLimiter({
        windowMs: 60 * 60 * 1000,
        limit: 5,
        keyGenerator: (c) => `password-reset:${getIp(c)}`,
        standardHeaders: "draft-6",
        message: rateLimited("Muitas solicitações de recuperação de senha. Tente novamente em 1 hora."),
    });

    const changePasswordRateLimiter = rateLimiter({
        windowMs: 15 * 60 * 1000,
        limit: 10,
        keyGenerator: (c) => `change-password:${getIp(c)}`,
        standardHeaders: "draft-6",
        message: rateLimited("Muitas tentativas de troca de senha. Tente novamente em 15 minutos."),
    });

    const changeEmailRateLimiter = rateLimiter({
        windowMs: 60 * 60 * 1000,
        limit: 5,
        keyGenerator: (c) => `change-email:${getIp(c)}`,
        standardHeaders: "draft-6",
        message: rateLimited("Muitas solicitações de troca de e-mail. Tente novamente em 1 hora."),
    });

    const accountExportRateLimiter = rateLimiter({
        windowMs: 60 * 60 * 1000,
        limit: 10,
        keyGenerator: (c) => `account-export:${getIp(c)}`,
        standardHeaders: "draft-6",
        message: rateLimited("Muitas exportações seguidas. Tente novamente em 1 hora."),
    });

    const authRateLimiter = rateLimiter({
        windowMs: 15 * 60 * 1000,
        limit: 30,
        keyGenerator: (c) => `auth:${getIp(c)}`,
        skip: (c) => c.req.method === "GET" && c.req.path === "/api/auth/get-session",
        standardHeaders: "draft-6",
        message: rateLimited("Muitas requisições. Tente novamente em instantes."),
    });

    app.use("/api/auth/sign-in/*", signInRateLimiter);
    app.use("/api/auth/request-password-reset", passwordResetRateLimiter);
    app.use("/api/auth/forget-password", passwordResetRateLimiter);
    app.use("/api/auth/change-password", changePasswordRateLimiter);
    app.use("/api/auth/change-email", changeEmailRateLimiter);
    app.use("/api/auth/*", authRateLimiter);
    app.use("/api/account/export", accountExportRateLimiter);
}
