/// <reference types="bun" />

import { describe, expect, it } from "bun:test";
import { unlink } from "fs/promises";
import { strFromU8, unzipSync } from "fflate";
import { slugify } from "../src/services/account-export.service";
import { toLocalFilePath } from "../src/utils/storage.utils";
import { PDF_BYTES, app, createPatient, signUp, uploadPdf, type TestUser } from "./setup/helpers";

function exportFor(user?: TestUser) {
    return app.fetch(
        new Request("http://localhost:3001/api/account/export", {
            headers: { "cf-connecting-ip": `198.51.100.${Math.floor(Math.random() * 250) + 1}`, ...(user ? { cookie: user.cookie } : {}) },
        }),
    );
}

async function unzipExport(user: TestUser) {
    const response = await exportFor(user);
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("application/zip");
    expect(response.headers.get("content-disposition")).toMatch(/^attachment; filename="calendia-export-\d{4}-\d{2}-\d{2}\.zip"$/);
    const files = unzipSync(new Uint8Array(await response.arrayBuffer()));
    const data = JSON.parse(strFromU8(files["dados.json"]));
    return { files, data, readme: strFromU8(files["LEIA-ME.txt"]) };
}

async function documentWithFile(user: TestUser, patientId: string | null, title: string) {
    const { target } = await uploadPdf(user);
    return user.caller.document.create({
        title,
        storageKey: target.storageKey,
        fileName: "laudo.pdf",
        mimeType: "application/pdf",
        fileSize: PDF_BYTES.length,
        patientId,
    });
}

describe("exportar meus dados (.zip com os arquivos)", () => {
    it("traz dados.json, LEIA-ME e os PDFs de documentos e prontuário, organizados por paciente", async () => {
        const ana = await signUp();
        const patientId = await createPatient(ana, { nome: "Maria José da Silva" });
        const doc = await documentWithFile(ana, patientId, "Laudo de avaliação");
        const geral = await documentWithFile(ana, null, "Modelo de contrato");

        const { target } = await uploadPdf(ana, "clinicalRecord");
        const record = await ana.caller.clinicalRecord.create({
            title: "Sessão inicial",
            patientId,
            storageKey: target.storageKey,
            fileName: "sessao.pdf",
            mimeType: "application/pdf",
            fileSize: PDF_BYTES.length,
            dateOfService: new Date("2026-12-10T13:00:00Z"),
        });

        const { files, data, readme } = await unzipExport(ana);
        const folder = `arquivos/pacientes/maria-jose-da-silva-${patientId.slice(0, 8)}`;

        const exportedDoc = data.documents.find((d: { id: string }) => d.id === doc.id);
        expect(exportedDoc.arquivo).toStartWith(`${folder}/documentos/`);
        expect(exportedDoc.arquivo).toContain("laudo-de-avaliacao");
        expect(files[exportedDoc.arquivo]).toEqual(PDF_BYTES);

        const exportedGeral = data.documents.find((d: { id: string }) => d.id === geral.id);
        expect(exportedGeral.arquivo).toStartWith("arquivos/documentos-gerais/");
        expect(files[exportedGeral.arquivo]).toEqual(PDF_BYTES);

        const exportedRecord = data.clinicalRecords.find((r: { id: string }) => r.id === record.id);
        expect(exportedRecord.arquivo).toBe(`${folder}/prontuario/2026-12-10-sessao-inicial-${record.id.slice(0, 8)}.pdf`);
        expect(files[exportedRecord.arquivo]).toEqual(PDF_BYTES);

        expect(data.psychologist.email).toBe(ana.email);
        expect(data.patients.map((p: { nome: string }) => p.nome)).toEqual(["Maria José da Silva"]);
        expect(readme).toContain("dados.json");
        expect(readme).not.toContain("não puderam ser incluídos");
    });

    it("PDF antigo guardado no banco vira arquivo e link externo vai no JSON", async () => {
        const ana = await signUp();
        const base64 = Buffer.from(PDF_BYTES).toString("base64");
        const legado = await ana.caller.document.create({ title: "Declaração antiga", content: `data:application/pdf;base64,${base64}` });
        const link = await ana.caller.document.create({ title: "No Drive", content: "https://drive.example.com/arquivo" });

        const { files, data } = await unzipExport(ana);
        const exportedLegado = data.documents.find((d: { id: string }) => d.id === legado.id);
        expect(files[exportedLegado.arquivo]).toEqual(PDF_BYTES);
        const exportedLink = data.documents.find((d: { id: string }) => d.id === link.id);
        expect(exportedLink.linkExterno).toBe("https://drive.example.com/arquivo");
        expect(exportedLink.arquivo).toBeUndefined();
        expect(JSON.stringify(data)).not.toContain(base64);
    });

    it("arquivo sumido do armazenamento não derruba a exportação e aparece no LEIA-ME", async () => {
        const ana = await signUp();
        const patientId = await createPatient(ana);
        const doc = await documentWithFile(ana, patientId, "Laudo perdido");
        const stored = await ana.caller.document.getById({ id: doc.id });
        await unlink(toLocalFilePath(stored!.storageKey!));

        const { files, data, readme } = await unzipExport(ana);
        const exportedDoc = data.documents.find((d: { id: string }) => d.id === doc.id);
        expect(exportedDoc.arquivoIndisponivel).toBe(true);
        expect(exportedDoc.arquivo).toBeUndefined();
        expect(Object.keys(files).filter((k) => k.endsWith(".pdf"))).toEqual([]);
        expect(readme).toContain('Documento "Laudo perdido"');
    });

    it("só traz os dados e arquivos da própria conta", async () => {
        const ana = await signUp();
        const bia = await signUp("Bia Outra Conta");
        const patientAna = await createPatient(ana, { nome: "Paciente da Ana" });
        await documentWithFile(ana, patientAna, "Laudo da Ana");
        const patientBia = await createPatient(bia, { nome: "Paciente da Bia" });
        await documentWithFile(bia, patientBia, "Laudo da Bia");

        const { files, data } = await unzipExport(bia);
        expect(data.psychologist.id).toBe(bia.id);
        expect(data.patients.map((p: { nome: string }) => p.nome)).toEqual(["Paciente da Bia"]);
        expect(Object.keys(files).some((k) => k.includes("paciente-da-ana"))).toBe(false);
        const pdfs = Object.keys(files).filter((k) => k.endsWith(".pdf"));
        expect(pdfs.length).toBe(1);
        expect(pdfs[0]).toStartWith(`arquivos/pacientes/paciente-da-bia-${patientBia.slice(0, 8)}/documentos/`);
        expect(JSON.stringify(data)).not.toContain(ana.id);
    });

    it("sem sessão responde 401", async () => {
        const response = await exportFor();
        expect(response.status).toBe(401);
        expect((await response.json()).code).toBe("UNAUTHORIZED");
    });

    it("slugify tira acento, símbolos e limita o tamanho", () => {
        expect(slugify("Avaliação Neuropsicológica / Laudo nº 2", "x")).toBe("avaliacao-neuropsicologica-laudo-n-2");
        expect(slugify("", "documento")).toBe("documento");
        expect(slugify("!!!", "documento")).toBe("documento");
        expect(slugify("a".repeat(100), "x").length).toBe(60);
    });
});
