import * as Sentry from "@sentry/hono/node";
import { sentry } from "@sentry/hono/node";
import { Hono } from "hono";
import { cors } from "hono/cors";
import { logger } from "hono/logger";
import { trpcServer } from "@hono/trpc-server";
import { appRouter } from "./routes/router";
import { createContext } from "./trpc/context";
import { auth } from "./lib/auth";
import { registerAuthRateLimiters } from "./lib/rate-limit";
import { patientProjections } from "./cqrs/patient/patient.projections";
import { appointmentProjections } from "./cqrs/appointment/appointment.projections";
import { storageService } from "./services/storage.service";
import { accountExportService } from "./services/account-export.service";
import { recordIssueInput, recordIssueService } from "./services/record-issue.service";
import { eventBus } from "./lib/cqrs";
import { runWithLocale, t } from "./i18n";
import { toLocale } from "./i18n/config";

let projectionsReady = false;

export function initProjections() {
    if (projectionsReady) return;
    patientProjections.init();
    appointmentProjections.init();
    projectionsReady = true;
}

export function createApp() {
    initProjections();

    const app = new Hono();

    app.use(sentry(app));

    if (process.env.NODE_ENV !== "production" && process.env.REQUEST_LOG !== "off") app.use("*", logger());
    const allowedOrigins = (process.env.ALLOWED_ORIGINS ?? "http://localhost:5173")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

    app.use(
        "*",
        cors({
            origin: allowedOrigins,
            allowHeaders: ["Content-Type", "Authorization"],
            allowMethods: ["POST", "GET", "OPTIONS", "PUT", "DELETE"],
            credentials: true,
        })
    );

    app.use("*", (c, next) => runWithLocale(toLocale(c.req.header("accept-language")), next));

    registerAuthRateLimiters(app);

    app.on(["POST", "GET"], "/api/auth/*", (c) => {
        return auth.handler(c.req.raw);
    });

    app.get("/api/health", (c) => {
        const deadLetters = eventBus.getDeadLetters();
        const healthy = deadLetters.length === 0;
        return c.json(
            { status: healthy ? "ok" : "degraded", deadLetterCount: deadLetters.length },
            healthy ? 200 : 503
        );
    });

    app.get("/api/account/export", async (c) => {
        const session = await auth.api.getSession({ headers: c.req.raw.headers });
        if (!session) return c.json({ code: "UNAUTHORIZED", message: t("auth.exportSignIn") }, 401);
        const { stream, fileName } = await accountExportService.build(session.user.id);
        return new Response(stream, {
            headers: {
                "Content-Type": "application/zip",
                "Content-Disposition": `attachment; filename="${fileName}"`,
                "Cache-Control": "no-store",
            },
        });
    });

    app.post("/api/patients/:id/record-issue", async (c) => {
        const session = await auth.api.getSession({ headers: c.req.raw.headers });
        if (!session) return c.json({ code: "UNAUTHORIZED", message: t("auth.required") }, 401);
        const input = recordIssueInput.safeParse(await c.req.json().catch(() => null));
        if (!input.success) return c.json({ code: "BAD_REQUEST", message: t("recordIssue.invalid") }, 400);
        const result = await recordIssueService.issue(session.user.id, c.req.param("id"), input.data);
        if (result.status === "not_found") return c.json({ code: "NOT_FOUND", message: t("notFound.patient") }, 404);
        if (result.status === "empty") return c.json({ code: "EMPTY", message: t("recordIssue.empty") }, 422);
        return new Response(result.stream, {
            headers: {
                "Content-Type": "application/zip",
                "Content-Disposition": `attachment; filename="${result.fileName}"`,
                "Cache-Control": "no-store",
            },
        });
    });

    app.put("/api/storage/local-upload/:token", (c) => {
        return storageService.saveLocalUpload(c.req.param("token"), c.req.raw);
    });

    app.get("/api/storage/local-download/:token", (c) => {
        return storageService.readLocalFile(c.req.param("token"));
    });

    app.use(
        "/trpc/*",
        trpcServer({
            router: appRouter,
            createContext: (_opts, c) =>
                createContext({ headers: c.req.raw.headers }),
            onError: ({ error, ctx }) => {
                if (error.code === "INTERNAL_SERVER_ERROR") {
                    Sentry.withScope((scope) => {
                        if (ctx?.session) {
                            scope.setUser({ id: ctx.session.user.id });
                        }
                        Sentry.captureException(error.cause ?? error);
                    });
                }
            },
        })
    );

    app.onError((err, c) => {
        Sentry.captureException(err);
        return c.json({ error: "Internal Server Error" }, 500);
    });

    return app;
}
