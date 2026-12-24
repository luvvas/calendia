import type { Hono } from "hono";
import { rateLimiter } from "hono-rate-limiter";
import { t } from "../i18n";
import type { MessageKey } from "../i18n/types";

export const clientIp = (header: (name: string) => string | null | undefined): string | null =>
    header("cf-connecting-ip") ??
    header("x-forwarded-for")?.split(",")[0].trim() ??
    header("x-real-ip") ??
    null;

export const getIp = (c: { req: { header: (name: string) => string | undefined } }) =>
    clientIp((name) => c.req.header(name)) ?? "unknown";

const rateLimited = (key: MessageKey) => () => ({ code: "RATE_LIMITED", message: t(key) });

export function registerAuthRateLimiters(app: Hono) {
    const signInRateLimiter = rateLimiter({
        windowMs: 15 * 60 * 1000,
        limit: 10,
        keyGenerator: (c) => `sign-in:${getIp(c)}`,
        standardHeaders: "draft-6",
        message: rateLimited("rateLimit.signIn"),
    });

    const passwordResetRateLimiter = rateLimiter({
        windowMs: 60 * 60 * 1000,
        limit: 5,
        keyGenerator: (c) => `password-reset:${getIp(c)}`,
        standardHeaders: "draft-6",
        message: rateLimited("rateLimit.passwordReset"),
    });

    const changePasswordRateLimiter = rateLimiter({
        windowMs: 15 * 60 * 1000,
        limit: 10,
        keyGenerator: (c) => `change-password:${getIp(c)}`,
        standardHeaders: "draft-6",
        message: rateLimited("rateLimit.changePassword"),
    });

    const changeEmailRateLimiter = rateLimiter({
        windowMs: 60 * 60 * 1000,
        limit: 5,
        keyGenerator: (c) => `change-email:${getIp(c)}`,
        standardHeaders: "draft-6",
        message: rateLimited("rateLimit.changeEmail"),
    });

    const accountExportRateLimiter = rateLimiter({
        windowMs: 60 * 60 * 1000,
        limit: 10,
        keyGenerator: (c) => `account-export:${getIp(c)}`,
        standardHeaders: "draft-6",
        message: rateLimited("rateLimit.export"),
    });

    const recordIssueRateLimiter = rateLimiter({
        windowMs: 60 * 60 * 1000,
        limit: 30,
        keyGenerator: (c) => `record-issue:${getIp(c)}`,
        standardHeaders: "draft-6",
        message: rateLimited("rateLimit.recordIssue"),
    });

    const authRateLimiter = rateLimiter({
        windowMs: 15 * 60 * 1000,
        limit: 30,
        keyGenerator: (c) => `auth:${getIp(c)}`,
        skip: (c) => c.req.method === "GET" && c.req.path === "/api/auth/get-session",
        standardHeaders: "draft-6",
        message: rateLimited("rateLimit.default"),
    });

    app.use("/api/auth/sign-in/*", signInRateLimiter);
    app.use("/api/auth/request-password-reset", passwordResetRateLimiter);
    app.use("/api/auth/forget-password", passwordResetRateLimiter);
    app.use("/api/auth/change-password", changePasswordRateLimiter);
    app.use("/api/auth/change-email", changeEmailRateLimiter);
    app.use("/api/auth/*", authRateLimiter);
    app.use("/api/account/export", accountExportRateLimiter);
    app.use("/api/patients/:id/record-issue", recordIssueRateLimiter);
}
