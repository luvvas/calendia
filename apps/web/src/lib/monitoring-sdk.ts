import { browserTracingIntegration, captureException, init } from "@sentry/react";
import { scrubEvent } from "./scrub-event";

export function start(dsn: string) {
    init({
        dsn,
        environment: import.meta.env.MODE,
        integrations: [browserTracingIntegration()],
        tracesSampleRate: 0.1,
        sendDefaultPii: false,
        beforeSend: scrubEvent,
        beforeSendTransaction: scrubEvent,
        beforeSendSpan: scrubEvent,
    });
    return captureException;
}
