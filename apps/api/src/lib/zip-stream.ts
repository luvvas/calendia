import { Zip, ZipDeflate, ZipPassThrough } from "fflate";

const PDF_DATA_URL = /^data:application\/pdf;base64,/i;

export interface ZipFile {
    path: string;
    load: () => Promise<Uint8Array | null>;
}

export interface ZipEntry {
    path: string;
    data: Uint8Array;
}

export function isPdfDataUrl(value: string): boolean {
    return PDF_DATA_URL.test(value);
}

export function decodePdfDataUrl(content: string): Uint8Array | null {
    try {
        return new Uint8Array(Buffer.from(content.slice(content.indexOf(",") + 1), "base64"));
    } catch {
        return null;
    }
}

export function zipStream(
    files: ZipFile[],
    closingEntries: (missingPaths: Set<string>) => ZipEntry[] | Promise<ZipEntry[]>,
    logLabel: string,
    onFailure?: () => Promise<void>
): ReadableStream<Uint8Array> {
    let pullWaiter: (() => void) | null = null;
    let cancelled = false;
    let settled = false;
    const waitForPull = () => new Promise<void>((resolve) => (pullWaiter = resolve));
    const releasePull = () => {
        const resolve = pullWaiter;
        pullWaiter = null;
        resolve?.();
    };

    const fail = async () => {
        if (settled) return;
        settled = true;
        try {
            await onFailure?.();
        } catch (err) {
            console.error(`[${logLabel}] Falha ao registrar o erro: ${err instanceof Error ? err.name : "desconhecido"}`);
        }
    };

    return new ReadableStream<Uint8Array>(
        {
            start(controller) {
                const zip = new Zip((err, chunk, final) => {
                    if (cancelled) return;
                    if (err) {
                        controller.error(err);
                        return;
                    }
                    controller.enqueue(chunk);
                    if (final) {
                        settled = true;
                        controller.close();
                    }
                });

                void (async () => {
                    try {
                        const missingPaths = new Set<string>();
                        for (const file of files) {
                            while (!cancelled && (controller.desiredSize ?? 1) <= 0) await waitForPull();
                            if (cancelled) return;
                            const bytes = await file.load();
                            if (!bytes) {
                                missingPaths.add(file.path);
                                continue;
                            }
                            const entry = new ZipPassThrough(file.path);
                            zip.add(entry);
                            entry.push(bytes, true);
                        }
                        for (const { path, data } of await closingEntries(missingPaths)) {
                            const entry = new ZipDeflate(path, { level: 6 });
                            zip.add(entry);
                            entry.push(data, true);
                        }
                        zip.end();
                    } catch (err) {
                        if (cancelled) return;
                        console.error(`[${logLabel}] Falha ao montar o arquivo: ${err instanceof Error ? err.message : String(err)}`);
                        await fail();
                        controller.error(err);
                    }
                })();
            },
            pull: releasePull,
            cancel() {
                cancelled = true;
                releasePull();
                return fail();
            },
        },
        { highWaterMark: 4 }
    );
}
