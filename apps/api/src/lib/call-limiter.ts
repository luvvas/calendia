export class CallLimiter {
    private readonly windows = new Map<string, { count: number; resetsAt: number }>();
    private readonly limit: number;
    private readonly windowMs: number;
    private readonly maxKeys: number;

    constructor(limit: number, windowMs: number, maxKeys = 10_000) {
        this.limit = limit;
        this.windowMs = windowMs;
        this.maxKeys = maxKeys;
    }

    allow(key: string, now: number = Date.now()): boolean {
        this.dropExpired(now);
        const current = this.windows.get(key);
        if (current) {
            current.count++;
            return current.count <= this.limit;
        }
        if (this.windows.size >= this.maxKeys) this.windows.delete(this.windows.keys().next().value!);
        this.windows.set(key, { count: 1, resetsAt: now + this.windowMs });
        return true;
    }

    private dropExpired(now: number) {
        for (const [key, { resetsAt }] of this.windows) {
            if (resetsAt > now) return;
            this.windows.delete(key);
        }
    }

    get size() {
        return this.windows.size;
    }
}
