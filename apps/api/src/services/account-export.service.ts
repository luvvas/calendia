import { strToU8 } from "fflate";
import { documentService } from "./document.service";
import { psychologistService } from "./psychologist.service";
import { storageService } from "./storage.service";
import { currentLocale, translatorFor } from "../i18n";
import { decodePdfDataUrl, isPdfDataUrl, zipStream, type ZipFile } from "../lib/zip-stream";
import type { Translate } from "../i18n/types";

type FileEntry = ZipFile & { label: string };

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

function isHttpUrl(value: string): boolean {
    return /^https?:\/\//i.test(value);
}

function readme(translate: Translate, exportedAt: string, missing: string[]): string {
    const sections = [translate("export.readme", { exportedAt })];
    if (missing.length > 0) {
        sections.push(translate("export.missing", { items: missing.map((item) => `  - ${item}`).join("\n") }));
    }
    return `${sections.join("\n\n")}\n`;
}

export const accountExportService = {
    async build(psychologistId: string) {
        const translate = translatorFor(currentLocale());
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
            const label = translate("export.document", { title: doc.title, day: day(doc.createdAt) });

            if (doc.storageKey) {
                const storageKey = doc.storageKey;
                files.push({ path: `${dir}/${name}`, label, load: () => storageService.readObject(storageKey, psychologistId) });
                return { ...doc, arquivo: `${dir}/${name}` };
            }
            if (content && isPdfDataUrl(content)) {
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
                label: translate("export.record", { title: record.title, day: day(record.dateOfService) }),
                load: () => storageService.readObject(storageKey, psychologistId),
            });
            return { ...record, arquivo: `${dir}/${name}` };
        });

        const fileName = `calendia-export-${data.exportedAt.slice(0, 10)}.zip`;

        const stream = zipStream(
            files,
            (missingPaths) => {
                const markMissing = <T extends object>(item: T) => {
                    const path = (item as { arquivo?: string }).arquivo;
                    return path && missingPaths.has(path)
                        ? { ...item, arquivo: undefined, arquivoIndisponivel: true }
                        : item;
                };
                const missing = files.filter((file) => missingPaths.has(file.path)).map((file) => file.label);
                const json = JSON.stringify(
                    {
                        ...data,
                        clinicalRecords: exportedRecords.map(markMissing),
                        documents: exportedDocuments.map(markMissing),
                    },
                    null,
                    2,
                );
                return [
                    { path: "dados.json", data: strToU8(json) },
                    { path: "LEIA-ME.txt", data: strToU8(readme(translate, data.exportedAt, missing)) },
                ];
            },
            "export",
        );

        return { stream, fileName };
    },
};
