import { Zip, ZipDeflate, ZipPassThrough, strToU8 } from "fflate";
import { documentService } from "./document.service";
import { psychologistService } from "./psychologist.service";
import { storageService } from "./storage.service";

const PDF_DATA_URL_PREFIX = "data:application/pdf;base64,";

type FileEntry = {
    path: string;
    load: () => Promise<Uint8Array | null>;
    label: string;
};

export function slugify(value: string | null | undefined, fallback: string): string {
    const slug = (value ?? "")
        .normalize("NFD")
        .replace(/[̀-ͯ]/g, "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 60)
        .replace(/-+$/g, "");
    return slug || fallback;
}

function day(value: Date | string | null | undefined): string {
    if (!value) return "sem-data";
    const date = value instanceof Date ? value : new Date(value);
    return Number.isNaN(date.getTime()) ? "sem-data" : date.toISOString().slice(0, 10);
}

function decodePdfDataUrl(content: string): Uint8Array | null {
    try {
        return new Uint8Array(Buffer.from(content.slice(PDF_DATA_URL_PREFIX.length), "base64"));
    } catch {
        return null;
    }
}

function isHttpUrl(value: string): boolean {
    return /^https?:\/\//i.test(value);
}

function readme(exportedAt: string, missing: string[]): string {
    const lines = [
        "Exportação dos seus dados na Calendia",
        `Gerada em ${exportedAt} (UTC).`,
        "",
        "dados.json",
        "  Todos os dados da conta em JSON: perfil, pacientes, prontuários, documentos,",
        "  agendamentos, lançamentos financeiros, cobranças e pagamentos.",
        "  Os campos \"arquivo\" apontam para o PDF correspondente dentro deste .zip.",
        "",
        "arquivos/pacientes/<paciente>/prontuario/",
        "  PDFs anexados aos registros de prontuário de cada paciente.",
        "arquivos/pacientes/<paciente>/documentos/",
        "  PDFs dos documentos ligados a cada paciente.",
        "arquivos/documentos-gerais/",
        "  PDFs dos documentos sem paciente (modelos, por exemplo).",
        "",
        "Este arquivo contém dados de saúde dos seus pacientes. Guarde-o em local seguro",
        "e apague as cópias de que não precisar mais.",
    ];
    if (missing.length > 0) {
        lines.push(
            "",
            "Arquivos que não puderam ser incluídos (não foram encontrados no armazenamento):",
            ...missing.map((item) => `  - ${item}`),
            "Se precisar deles, escreva para contato@calendia.app.br.",
        );
    }
    return `${lines.join("\n")}\n`;
}

export const accountExportService = {
    async build(psychologistId: string) {
        const [data, documents] = await Promise.all([
            psychologistService.exportData(psychologistId),
            documentService.list(psychologistId),
        ]);

        const patientFolder = new Map<string, string>();
        for (const patient of data.patients) {
            patientFolder.set(patient.id, `${slugify(patient.nome, "paciente")}-${patient.id.slice(0, 8)}`);
        }
        const folderFor = (patientId: string | null | undefined) =>
            patientId && patientFolder.has(patientId)
                ? `arquivos/pacientes/${patientFolder.get(patientId)}`
                : null;

        const files: FileEntry[] = [];
        const contentById = new Map(documents.map((doc) => [doc.id, doc.content]));

        const exportedDocuments = data.documents.map((doc) => {
            const base = folderFor(doc.patientId);
            const dir = base ? `${base}/documentos` : "arquivos/documentos-gerais";
            const name = `${day(doc.createdAt)}-${slugify(doc.title, "documento")}-${doc.id.slice(0, 8)}.pdf`;
            const content = contentById.get(doc.id) ?? null;
            const label = `Documento "${doc.title}" (${day(doc.createdAt)})`;

            if (doc.storageKey) {
                const storageKey = doc.storageKey;
                files.push({ path: `${dir}/${name}`, label, load: () => storageService.readObject(storageKey, psychologistId) });
                return { ...doc, arquivo: `${dir}/${name}` };
            }
            if (content?.startsWith(PDF_DATA_URL_PREFIX)) {
                files.push({ path: `${dir}/${name}`, label, load: async () => decodePdfDataUrl(content) });
                return { ...doc, arquivo: `${dir}/${name}` };
            }
            if (content && isHttpUrl(content)) {
                return { ...doc, linkExterno: content };
            }
            return doc;
        });

        const exportedRecords = data.clinicalRecords.map((record) => {
            if (!record.storageKey) return record;
            const base = folderFor(record.patientId) ?? "arquivos/prontuario-sem-paciente";
            const dir = base.endsWith("prontuario-sem-paciente") ? base : `${base}/prontuario`;
            const name = `${day(record.dateOfService)}-${slugify(record.title, "registro")}-${record.id.slice(0, 8)}.pdf`;
            const storageKey = record.storageKey;
            files.push({
                path: `${dir}/${name}`,
                label: `Prontuário "${record.title}" (${day(record.dateOfService)})`,
                load: () => storageService.readObject(storageKey, psychologistId),
            });
            return { ...record, arquivo: `${dir}/${name}` };
        });

        const fileName = `calendia-export-${data.exportedAt.slice(0, 10)}.zip`;

        let pullWaiter: (() => void) | null = null;
        const waitForPull = () => new Promise<void>((resolve) => (pullWaiter = resolve));

        const stream = new ReadableStream<Uint8Array>(
            {
                start(controller) {
                    const zip = new Zip((err, chunk, final) => {
                        if (err) {
                            controller.error(err);
                            return;
                        }
                        controller.enqueue(chunk);
                        if (final) controller.close();
                    });

                    const addText = (path: string, text: string) => {
                        const entry = new ZipDeflate(path, { level: 6 });
                        zip.add(entry);
                        entry.push(strToU8(text), true);
                    };

                    void (async () => {
                        try {
                            const missing: string[] = [];
                            const missingPaths = new Set<string>();
                            for (const file of files) {
                                while ((controller.desiredSize ?? 1) <= 0) await waitForPull();
                                const bytes = await file.load();
                                if (!bytes) {
                                    missing.push(file.label);
                                    missingPaths.add(file.path);
                                    continue;
                                }
                                const entry = new ZipPassThrough(file.path);
                                zip.add(entry);
                                entry.push(bytes, true);
                            }

                            const markMissing = <T extends object>(item: T) => {
                                const path = (item as { arquivo?: string }).arquivo;
                                return path && missingPaths.has(path)
                                    ? { ...item, arquivo: undefined, arquivoIndisponivel: true }
                                    : item;
                            };

                            addText(
                                "dados.json",
                                JSON.stringify(
                                    {
                                        ...data,
                                        clinicalRecords: exportedRecords.map(markMissing),
                                        documents: exportedDocuments.map(markMissing),
                                    },
                                    null,
                                    2,
                                ),
                            );
                            addText("LEIA-ME.txt", readme(data.exportedAt, missing));
                            zip.end();
                        } catch (err) {
                            console.error(
                                `[export] Falha ao montar a exportação: ${err instanceof Error ? err.message : String(err)}`,
                            );
                            controller.error(err);
                        }
                    })();
                },
                pull() {
                    const resolve = pullWaiter;
                    pullWaiter = null;
                    resolve?.();
                },
            },
            { highWaterMark: 4 },
        );

        return { stream, fileName };
    },
};
