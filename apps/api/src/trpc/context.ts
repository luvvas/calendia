import { db } from "../db";
import { auth } from "../lib/auth";
import { accessLogService } from "../services/access-log.service";

export type Context = {
    db: typeof db;
    session: typeof auth.$Infer.Session | null;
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
    };
}
