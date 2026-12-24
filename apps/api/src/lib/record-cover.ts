import { createRequire } from "module";
import PDFDocument from "pdfkit";
import type { RecordRequester } from "../db/schema";

const REQUESTER_LABELS: Record<RecordRequester, string> = {
    paciente: "paciente",
    representante: "representante legal",
    judicial: "ordem judicial",
};

const require = createRequire(import.meta.url);
const REGULAR = require.resolve("dejavu-fonts-ttf/ttf/DejaVuSans.ttf");
const BOLD = require.resolve("dejavu-fonts-ttf/ttf/DejaVuSans-Bold.ttf");
const INVISIBLE = /[\u0000-\u0009\u000b-\u001f\u007f-\u009f\u00ad\u200b-\u200f\u202a-\u202e\u2060-\u2064\ufe00-\ufe0f\ufeff]/gu;

export const UNSUPPORTED_MARK = "[?]";

export interface CoverItem {
    date: string;
    title: string;
    kind: string;
    fileName: string | null;
    link: string | null;
    text: string | null;
    missing: boolean;
}

export interface CoverInput {
    patient: [label: string, value: string | null | undefined][];
    psychologistName: string;
    crp: string | null | undefined;
    issuedAt: string;
    requester: RecordRequester;
    requestedOn: string;
    period: string;
    omitsTestMaterial: boolean;
    items: CoverItem[];
}

export function toPrintable(value: string, hasGlyph: (codePoint: number) => boolean): string {
    const clean = value
        .normalize("NFC")
        .replace(/\r\n?/g, "\n")
        .replaceAll("\t", "    ")
        .replace(/[\u00a0\u2000-\u200a\u202f]/g, " ")
        .replace(INVISIBLE, "");
    return Array.from(clean)
        .map((char) => (char === "\n" || hasGlyph(char.codePointAt(0)!) ? char : UNSUPPORTED_MARK))
        .join("");
}

export async function buildRecordCover(input: CoverInput): Promise<Uint8Array> {
    const doc = new PDFDocument({
        size: "A4",
        margin: 56,
        bufferPages: true,
        font: REGULAR,
        info: { Title: "Prontuário psicológico", Producer: "Calendia", Creator: "Calendia" },
    });
    const chunks: Uint8Array[] = [];
    const finished = new Promise<Uint8Array>((resolve, reject) => {
        doc.on("data", (chunk: Uint8Array) => chunks.push(chunk));
        doc.on("end", () => resolve(new Uint8Array(Buffer.concat(chunks))));
        doc.on("error", reject);
    });

    doc.registerFont("Regular", REGULAR);
    doc.registerFont("Bold", BOLD);
    doc.font("Regular");
    const { font } = (doc as unknown as { _font: { font: { hasGlyphForCodePoint(codePoint: number): boolean } } })._font;
    const printable = (text: string) => toPrintable(text, (codePoint) => font.hasGlyphForCodePoint(codePoint));

    const heading = (text: string) => {
        if (doc.y > doc.page.height - 140) doc.addPage();
        doc.moveDown(1.2).font("Bold").fontSize(12).text(printable(text)).moveDown(0.4);
    };
    const field = (label: string, value: string | null | undefined) => {
        if (!value?.trim()) return;
        doc.font("Bold").fontSize(10).text(`${label}: `, { continued: true });
        doc.font("Regular").text(printable(value.trim()));
    };
    const paragraph = (text: string) => doc.font("Regular").fontSize(10).text(printable(text), { lineGap: 2 });

    doc.font("Bold").fontSize(18).text("Prontuário psicológico");
    doc.font("Regular").fontSize(10).text("Cópia emitida para entrega");

    heading("Paciente");
    for (const [label, value] of input.patient) field(label, value);

    heading("Profissional responsável");
    field("Nome", input.psychologistName);
    field("CRP", input.crp);

    heading("Emissão");
    field("Emitido em", input.issuedAt);
    field("A pedido de", REQUESTER_LABELS[input.requester]);
    field("Data do pedido", input.requestedOn);
    field("Período", input.period);

    const missingCount = input.items.filter((item) => item.missing).length;
    if (missingCount > 0) {
        heading("Atenção: cópia incompleta");
        paragraph(
            `${missingCount === 1 ? "1 arquivo não foi encontrado" : `${missingCount} arquivos não foram encontrados`} no armazenamento e não está nesta cópia. Veja no índice os itens marcados como indisponíveis.`
        );
    }

    heading("Índice");
    paragraph("Registros finalizados e documentos ligados ao paciente até a data da emissão. As datas dos registros são as do prontuário; as dos documentos, as de inclusão no sistema. Registros feitos até dezembro de 2026 podem trazer a data em que foram cadastrados, e não a do atendimento.");
    const hasUnsupported = input.items.some((item) =>
        [item.title, item.text ?? ""].some((text) => printable(text).split(UNSUPPORTED_MARK).length > text.split(UNSUPPORTED_MARK).length)
    );
    if (hasUnsupported) {
        doc.moveDown(0.4);
        paragraph(`Caracteres sem representação neste PDF, como emojis, aparecem como ${UNSUPPORTED_MARK}.`);
    }
    if (input.omitsTestMaterial) {
        doc.moveDown(0.4);
        paragraph(
            "Há material de aplicação de testes psicológicos, que fica em arquivo de acesso exclusivo do profissional e não faz parte desta cópia (Resolução CFP nº 01/2009, art. 2º, V)."
        );
    }
    input.items.forEach((item, index) => {
        if (doc.y > doc.page.height - 110) doc.addPage();
        doc.moveDown(0.7).font("Bold").fontSize(10).text(printable(`${index + 1}. ${item.title.replace(/\s+/g, " ")}`));
        doc.font("Regular").fontSize(9).text(printable(`${item.date} · ${item.kind}`));
        if (item.fileName) doc.text(printable(item.missing ? "Arquivo indisponível" : `Arquivo: ${item.fileName}`));
        if (item.link) doc.text(printable(`Link externo: ${item.link}`));
        if (item.text) doc.text("Texto nas páginas seguintes deste arquivo");
        if (!item.fileName && !item.link && !item.text) doc.text("Sem conteúdo anexado");
    });

    input.items.forEach((item, index) => {
        if (!item.text) return;
        doc.addPage().font("Bold").fontSize(13).text(printable(`${index + 1}. ${item.title.replace(/\s+/g, " ")}`));
        doc.font("Regular").fontSize(9).text(printable(`${item.date} · ${item.kind}`)).moveDown();
        paragraph(item.text);
    });

    const { start, count } = doc.bufferedPageRange();
    for (let i = start; i < start + count; i++) {
        doc.switchToPage(i);
        doc.page.margins.bottom = 0;
        doc.font("Regular")
            .fontSize(8)
            .text(`Documento sigiloso · página ${i + 1} de ${count}`, 56, doc.page.height - 36, {
                align: "center",
                width: doc.page.width - 112,
                lineBreak: false,
            });
    }

    doc.end();
    return finished;
}
