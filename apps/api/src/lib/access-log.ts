import { clientIp } from "./rate-limit";

export const ACCESS_LOG_RETENTION_MONTHS = 6;
export const ACCESS_THROTTLE_MS = 30 * 60 * 1000;

const MAX_USER_AGENT = 512;
const MAX_EMAIL = 320;

export interface ConnectionInfo {
    ip: string | null;
    porta: number | null;
    userAgent: string | null;
}

export function parsePort(value: string | null | undefined): number | null {
    if (!value) return null;
    const trimmed = value.trim();
    if (!/^\d{1,5}$/.test(trimmed)) return null;
    const port = Number(trimmed);
    return port >= 1 && port <= 65535 ? port : null;
}

export function connectionInfo(headers: Headers | null | undefined, portHeader?: string): ConnectionInfo {
    if (!headers) return { ip: null, porta: null, userAgent: null };
    const userAgent = headers.get("user-agent");
    return {
        ip: clientIp((name) => headers.get(name)),
        porta: portHeader ? parsePort(headers.get(portHeader)) : null,
        userAgent: userAgent ? userAgent.slice(0, MAX_USER_AGENT) : null,
    };
}

export function normalizeTypedEmail(value: unknown): string | null {
    if (typeof value !== "string") return null;
    const email = value.trim().toLowerCase();
    return email ? email.slice(0, MAX_EMAIL) : null;
}

export function accessLogCutoff(now: Date): Date {
    const cutoff = new Date(now);
    cutoff.setUTCMonth(cutoff.getUTCMonth() - ACCESS_LOG_RETENTION_MONTHS);
    return cutoff;
}

export class AccessThrottle {
    private readonly lastSeen = new Map<string, number>();
    private readonly windowMs: number;

    constructor(windowMs: number = ACCESS_THROTTLE_MS) {
        this.windowMs = windowMs;
    }

    shouldRecord(sessionId: string, now: Date): boolean {
        const last = this.lastSeen.get(sessionId);
        if (last !== undefined && now.getTime() - last < this.windowMs) return false;
        this.mark(sessionId, now);
        return true;
    }

    mark(sessionId: string, now: Date) {
        this.lastSeen.set(sessionId, now.getTime());
    }

    forget(sessionId: string) {
        this.lastSeen.delete(sessionId);
    }

    prune(now: Date) {
        for (const [sessionId, last] of this.lastSeen) {
            if (now.getTime() - last >= this.windowMs) this.lastSeen.delete(sessionId);
        }
    }

    get size() {
        return this.lastSeen.size;
    }
}
