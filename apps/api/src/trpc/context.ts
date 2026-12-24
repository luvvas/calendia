import { db } from "../db";
import { auth } from "../lib/auth";
import { clientIp } from "../lib/rate-limit";
import { accessLogService } from "../services/access-log.service";

export type Context = {
    db: typeof db;
    session: typeof auth.$Infer.Session | null;
    ip?: string | null;
};

export async function createContext(opts: { headers: Headers }): Promise<Context> {
    const session = await auth.api.getSession({
        headers: opts.headers,
    });

    if (session) {
        await accessLogService.recordAccess({
            sessionId: session.session.id,
            userId: session.user.id,
            headers: opts.headers,
        });
    }

    return {
        db,
        session,
        ip: clientIp((name) => opts.headers.get(name)),
    };
}
