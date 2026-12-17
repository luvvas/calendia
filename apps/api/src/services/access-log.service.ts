import { lt } from "drizzle-orm";
import { client, db } from "../db";
import { appAccessLog, type AccessLogEvent } from "../db/schema";
import { AccessThrottle, accessLogCutoff, connectionInfo, normalizeTypedEmail } from "../lib/access-log";

export const ACCESS_LOG_CLEANUP_LOCK_KEY = 7_391_204_519;
export const ACCESS_LOG_CLEANUP_INTERVAL_MS = 24 * 60 * 60 * 1000;

const THROTTLE_PRUNE_SIZE = 10_000;

export interface AccessLogEntry {
    event: AccessLogEvent;
    userId: string | null;
    email?: string | null;
    headers: Headers | null | undefined;
    now?: Date;
}

export interface SessionRef {
    sessionId: string;
    userId: string;
    headers: Headers | null | undefined;
}

export interface CleanupResult {
    locked: boolean;
    deleted: number;
}

const throttle = new AccessThrottle();

function portHeader() {
    return process.env.ACCESS_LOG_PORT_HEADER?.trim().toLowerCase() || undefined;
}

function errorMessage(err: unknown): string {
    return err instanceof Error ? err.message : String(err);
}

export const accessLogService = {
    async write(row: typeof appAccessLog.$inferInsert) {
        await db.insert(appAccessLog).values(row);
    },

    async record(entry: AccessLogEntry) {
        try {
            const info = connectionInfo(entry.headers, portHeader());
            await accessLogService.write({
                id: crypto.randomUUID(),
                userId: entry.userId,
                event: entry.event,
                email: entry.email ?? null,
                ip: info.ip,
                porta: info.porta,
                userAgent: info.userAgent,
                createdAt: entry.now ?? new Date(),
            });
        } catch (err) {
            console.error(`[registro-de-acesso] Falha ao gravar o evento ${entry.event}: ${errorMessage(err)}`);
        }
    },

    async recordLogin(ref: SessionRef, now: Date = new Date()) {
        throttle.mark(ref.sessionId, now);
        await accessLogService.record({ event: "login", userId: ref.userId, headers: ref.headers, now });
    },

    async recordLogout(ref: SessionRef, now: Date = new Date()) {
        throttle.forget(ref.sessionId);
        await accessLogService.record({ event: "logout", userId: ref.userId, headers: ref.headers, now });
    },

    async recordFailedLogin(typedEmail: unknown, headers: Headers | null | undefined, now: Date = new Date()) {
        await accessLogService.record({
            event: "login_falhou",
            userId: null,
            email: normalizeTypedEmail(typedEmail),
            headers,
            now,
        });
    },

    async recordAccess(ref: SessionRef, now: Date = new Date()) {
        if (throttle.size > THROTTLE_PRUNE_SIZE) throttle.prune(now);
        if (!throttle.shouldRecord(ref.sessionId, now)) return;
        await accessLogService.record({ event: "acesso", userId: ref.userId, headers: ref.headers, now });
    },

    async deleteExpired(now: Date): Promise<number> {
        const deleted = await db
            .delete(appAccessLog)
            .where(lt(appAccessLog.createdAt, accessLogCutoff(now)))
            .returning({ id: appAccessLog.id });
        return deleted.length;
    },

    async runCleanup(now: Date = new Date()): Promise<CleanupResult> {
        const result: CleanupResult = { locked: false, deleted: 0 };
        const connection = await client.reserve();
        try {
            const [lock] = await connection<{ locked: boolean }[]>`select pg_try_advisory_lock(${ACCESS_LOG_CLEANUP_LOCK_KEY}) as locked`;
            if (!lock?.locked) {
                return result;
            }
            result.locked = true;
            try {
                throttle.prune(now);
                result.deleted = await accessLogService.deleteExpired(now);
            } finally {
                await connection`select pg_advisory_unlock(${ACCESS_LOG_CLEANUP_LOCK_KEY})`;
            }
            return result;
        } finally {
            connection.release();
        }
    },

    start(): () => void {
        let running = false;
        const tick = async () => {
            if (running) return;
            running = true;
            try {
                const { deleted } = await accessLogService.runCleanup();
                if (deleted > 0) console.log(`[registro-de-acesso] ${deleted} registro(s) com mais de 6 meses apagado(s).`);
            } catch (err) {
                console.error(`[registro-de-acesso] Limpeza diária falhou: ${errorMessage(err)}`);
            } finally {
                running = false;
            }
        };
        void tick();
        const timer = setInterval(tick, ACCESS_LOG_CLEANUP_INTERVAL_MS);
        return () => clearInterval(timer);
    },
};
