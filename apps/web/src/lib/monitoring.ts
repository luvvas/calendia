import type { captureException } from "@sentry/react";

type Capture = typeof captureException;
type Report = Parameters<Capture>;

const MAX_QUEUED = 20;

export function createMonitoring(load: () => Promise<Capture>) {
    let capture: Capture | null = null;
    let loading: Promise<void> | null = null;
    let queue: Report[] = [];
    let stopListening = () => {};

    const enqueue = (...report: Report) => {
        if (queue.length < MAX_QUEUED) queue.push(report);
        void start();
    };
    const onError = (event: ErrorEvent) =>
        enqueue(event.error ?? event.message, { mechanism: { type: "onerror", handled: false } });
    const onRejection = (event: PromiseRejectionEvent) =>
        enqueue(event.reason, { mechanism: { type: "onunhandledrejection", handled: false } });

    function start() {
        loading ??= load()
            .then((loaded) => {
                capture = loaded;
                for (const report of queue) loaded(...report);
            })
            .catch(() => {})
            .finally(() => {
                stopListening();
                queue = [];
            });
        return loading;
    }

    return {
        listen() {
            window.addEventListener("error", onError);
            window.addEventListener("unhandledrejection", onRejection);
            stopListening = () => {
                window.removeEventListener("error", onError);
                window.removeEventListener("unhandledrejection", onRejection);
            };
        },
        start,
        report(...report: Report) {
            if (capture) capture(...report);
            else enqueue(...report);
        },
    };
}

const dsn = import.meta.env.PROD ? import.meta.env.VITE_SENTRY_DSN : undefined;
let sdkLoading = false;

const monitoring = createMonitoring(async () => {
    sdkLoading = true;
    try {
        const sdk = await import("./monitoring-sdk");
        return sdk.start(dsn!);
    } finally {
        sdkLoading = false;
    }
});

export function isSdkLoadFailure(error: Error, loading = sdkLoading) {
    if (error.message.includes("monitoring-sdk")) return true;
    const namesAnotherFile = /\.(js|css)\b/.test(error.message);
    return loading && !namesAnotherFile;
}

export function reportError(...report: Report) {
    if (dsn) monitoring.report(...report);
}

export function startMonitoringWhenIdle() {
    if (!dsn) return;
    monitoring.listen();
    const start = () => void monitoring.start();
    const schedule = () => {
        if ("requestIdleCallback" in window) requestIdleCallback(start, { timeout: 5_000 });
        else setTimeout(start, 2_000);
    };
    if (document.readyState === "complete") schedule();
    else window.addEventListener("load", schedule, { once: true });
}
