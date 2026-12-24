import { mkdir, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";
import PDFDocument from "pdfkit";
import { encryptField } from "../lib/encryption";
import { buildStorageKey, getDriver, toLocalFilePath } from "../utils/storage.utils";
import type { DemoDocument } from "./demo-clinical";
import { db } from "./index";
import { document } from "./schema";

const require = createRequire(import.meta.url);
const REGULAR = require.resolve("dejavu-fonts-ttf/ttf/DejaVuSans.ttf");
const BOLD = require.resolve("dejavu-fonts-ttf/ttf/DejaVuSans-Bold.ttf");

export async function buildDemoPdf({ title, body }: DemoDocument): Promise<Buffer> {
    const doc = new PDFDocument({ size: "A4", margin: 64, font: REGULAR, info: { Title: title } });
    const chunks: Buffer[] = [];
    const finished = new Promise<Buffer>((resolve, reject) => {
        doc.on("data", (chunk: Buffer) => chunks.push(chunk));
        doc.on("end", () => resolve(Buffer.concat(chunks)));
        doc.on("error", reject);
    });
    doc.font(BOLD).fontSize(18).text(title).moveDown();
    doc.font(REGULAR).fontSize(11);
    for (const paragraph of body) doc.text(paragraph, { lineGap: 4 }).moveDown();
    doc.moveDown(2).fontSize(9).text("Documento fictício, criado para demonstração.");
    doc.end();
    return finished;
}

export type DemoDocumentRow = { demo: DemoDocument; createdAt: Date; patientId?: string; isTemplate?: boolean };

export async function insertDemoDocuments(psychologistId: string, rows: DemoDocumentRow[]) {
    const isLocal = getDriver() === "local";
    const values = [];
    for (const { demo, createdAt, patientId, isTemplate = false } of rows) {
        const fileName = `${demo.title}.pdf`;
        const storageKey = buildStorageKey(psychologistId, fileName);
        const row = {
            id: crypto.randomUUID(),
            psychologistId,
            patientId,
            title: encryptField(demo.title) ?? demo.title,
            type: demo.type,
            isTemplate,
            createdAt,
            updatedAt: createdAt,
        };
        if (!isLocal) {
            values.push(row);
            continue;
        }
        const pdf = await buildDemoPdf(demo);
        const filePath = toLocalFilePath(storageKey);
        await mkdir(path.dirname(filePath), { recursive: true });
        await writeFile(filePath, pdf);
        values.push({ ...row, storageKey, fileName, mimeType: "application/pdf", fileSize: pdf.length });
    }
    await db.insert(document).values(values);
    if (!isLocal) console.log("  ! STORAGE_DRIVER não é local: documentos criados sem arquivo");
}
