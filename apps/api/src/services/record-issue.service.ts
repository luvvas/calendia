import { z } from "zod";
import { patientQueries } from "../cqrs/patient/patient.queries";
import { RECORD_REQUESTERS } from "../db/schema";
import { buildRecordCover, type CoverInput, type CoverItem } from "../lib/record-cover";
import { decodePdfDataUrl, isPdfDataUrl, zipStream, type ZipFile } from "../lib/zip-stream";
import { isHttpUrl } from "../utils/url.utils";
import { slugify } from "./account-export.service";
import { clinicalAccessLogService } from "./clinical-access-log.service";
import { clinicalRecordService } from "./clinical-record.service";
import { documentService } from "./document.service";
import { psychologistService } from "./psychologist.service";
import { storageService } from "./storage.service";

export const TEST_MATERIAL_CATEGORY = "teste_psicologico";

const RECORD_KINDS: Record<string, string> = {
    evolucao: "Evolução",
    contrato: "Contrato",
    atestado: "Atestado",
    laudo: "Laudo / Parecer",
    documento_externo: "Documento externo",
};

const TIME_ZONE = "America/Sao_Paulo";
const DAY = new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit" });
const MOMENT = new Intl.DateTimeFormat("pt-BR", { timeZone: TIME_ZONE, dateStyle: "short", timeStyle: "short" });

const brDay = (day: string) => day.split("-").reverse().join("/");

export const recordIssueInput = z
    .object({
        requester: z.enum(RECORD_REQUESTERS),
        requestedOn: z.iso.date(),
        from: z.iso.date().optional(),
        to: z.iso.date().optional(),
        testMaterialIds: z.array(z.string().min(1)).max(1000).default([]),
    })
    .refine((v) => v.requestedOn <= DAY.format(new Date()))
    .refine((v) => !v.from || !v.to || v.from <= v.to);

export type RecordIssueInput = z.infer<typeof recordIssueInput>;

export type RecordIssueResult =
    | { status: "not_found" }
    | { status: "empty" }
    | { status: "ok"; stream: ReadableStream<Uint8Array>; fileName: string };

interface Source {
    id: string;
    title: string;
    day: string;
    kind: string;
    folder: string;
    storageKey: string | null;
    content: string | null;
    text: string | null;
}

function periodLabel({ from, to }: RecordIssueInput) {
    if (from && to) return `de ${brDay(from)} a ${brDay(to)}`;
    if (from) return `a partir de ${brDay(from)}`;
    if (to) return `até ${brDay(to)}`;
    return "todo o acompanhamento";
}

export const recordIssueService = {
    async issue(psychologistId: string, patientId: string, input: RecordIssueInput, now: Date = new Date()): Promise<RecordIssueResult> {
        const patient = await patientQueries.findById(psychologistId, patientId);
        if (!patient) return { status: "not_found" };

        const [psychologist, records, documents] = await Promise.all([
            psychologistService.getById(psychologistId),
            clinicalRecordService.list(psychologistId, { patientId }),
            documentService.list(psychologistId, { patientId, isTemplate: false }),
        ]);

        const inPeriod = (day: string) => (!input.from || day >= input.from) && (!input.to || day <= input.to);
        const markedAsTest = new Set(input.testMaterialIds);
        const finalized = records.filter((record) => record.status === "finalized" && inPeriod(DAY.format(record.dateOfService)));
        const issuableDocuments = documents.filter((doc) => inPeriod(DAY.format(doc.createdAt)));
        const isTestRecord = (record: { id: string; category: string }) =>
            record.category === TEST_MATERIAL_CATEGORY || markedAsTest.has(record.id);
        const sources: Source[] = [
            ...finalized
                .filter((record) => !isTestRecord(record))
                .map((record) => ({
                    id: record.id,
                    title: record.title,
                    day: DAY.format(record.dateOfService),
                    kind: RECORD_KINDS[record.category] ?? "Registro",
                    folder: "prontuario",
                    storageKey: record.storageKey,
                    content: record.fileUrl,
                    text: record.textContent?.trim() || null,
                })),
            ...issuableDocuments.filter((doc) => !markedAsTest.has(doc.id)).map((doc) => ({
                id: doc.id,
                title: doc.title,
                day: DAY.format(doc.createdAt),
                kind: "Documento",
                folder: "documentos",
                storageKey: doc.storageKey,
                content: doc.content,
                text: !doc.storageKey && doc.content && !/^\s*data:/i.test(doc.content) && !isHttpUrl(doc.content) ? doc.content.trim() || null : null,
            })),
        ].sort((a, b) => a.day.localeCompare(b.day) || a.title.localeCompare(b.title, "pt-BR"));

        if (sources.length === 0) return { status: "empty" };

        const files: ZipFile[] = [];
        const items: Omit<CoverItem, "missing">[] = sources.map((source) => {
            const path = `${source.folder}/${source.day}-${slugify(source.title, "registro")}-${source.id.slice(0, 8)}.pdf`;
            const { storageKey, content } = source;
            let fileName: string | null = null;
            if (storageKey) {
                files.push({ path, load: () => storageService.readObject(storageKey, psychologistId) });
                fileName = path;
            } else if (content && isPdfDataUrl(content)) {
                files.push({ path, load: async () => decodePdfDataUrl(content) });
                fileName = path;
            }
            return {
                date: brDay(source.day),
                title: source.title,
                kind: source.kind,
                fileName,
                link: !fileName && content && isHttpUrl(content) ? content : null,
                text: source.text,
            };
        });

        const patientFields: CoverInput["patient"] = [
            ["Nome", patient.nome],
            ["Nome social", patient.nomeSocial],
            ["Data de nascimento", patient.dataNascimento ? brDay(patient.dataNascimento.toISOString().slice(0, 10)) : null],
            ["CPF", patient.cpf],
            ["RG", patient.rg],
            ["Telefone", patient.telefone],
            ["E-mail", patient.email],
            ["Endereço", [patient.endereco, patient.cidade, patient.uf, patient.cep].filter(Boolean).join(", ")],
            ["Representante legal", [patient.respLegalNome, patient.respLegalParentesco].filter(Boolean).join(", ")],
        ];

        const issue = {
            psychologistId,
            patientId,
            requester: input.requester,
            requestedOn: input.requestedOn,
            periodFrom: input.from ?? null,
            periodTo: input.to ?? null,
        };
        await clinicalAccessLogService.recordIssue({ ...issue, action: "emitiu", now });

        const stream = zipStream(
            files,
            async (missingPaths) => [
                {
                    path: "capa-e-indice.pdf",
                    data: await buildRecordCover({
                        patient: patientFields,
                        psychologistName: psychologist?.name ?? "",
                        crp: psychologist?.crp,
                        issuedAt: MOMENT.format(now),
                        requester: input.requester,
                        requestedOn: brDay(input.requestedOn),
                        period: periodLabel(input),
                        omitsTestMaterial: finalized.some(isTestRecord) || issuableDocuments.some((doc) => markedAsTest.has(doc.id)),
                        items: items.map((item) => ({ ...item, missing: !!item.fileName && missingPaths.has(item.fileName) })),
                    }),
                },
            ],
            "emissao-de-prontuario",
            () => clinicalAccessLogService.recordIssue({ ...issue, action: "emissao_falhou", now: new Date() })
        );

        return {
            status: "ok",
            stream,
            fileName: `prontuario-${slugify(patient.nome, "paciente")}-${DAY.format(now)}.zip`,
        };
    },
};
