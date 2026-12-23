import { browserTracingIntegration, captureException, init } from "@sentry/react";

const SENSITIVE_HEADER = /cookie|authorization|x-auth-token|password|token|auth/i;

export function start(dsn: string) {
    init({
        dsn,
        environment: import.meta.env.MODE,
        integrations: [browserTracingIntegration()],
        tracesSampleRate: 0.1,
        sendDefaultPii: false,
        beforeSend(event) {
            const headers = event.request?.headers;
            if (headers) {
                for (const key of Object.keys(headers)) {
                    if (SENSITIVE_HEADER.test(key)) delete headers[key];
                }
            }
            return event;
        },
    });
    return captureException;
}
