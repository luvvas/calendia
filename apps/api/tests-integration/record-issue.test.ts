/// <reference types="bun" />

import { describe, expect, it, spyOn } from "bun:test";
import { unlink } from "fs/promises";
import { unzipSync } from "fflate";
import { sql } from "drizzle-orm";
import * as cover from "../src/lib/record-cover";
import { clinicalAccessLogService } from "../src/services/clinical-access-log.service";
import { storageService } from "../src/services/storage.service";
import { toLocalFilePath } from "../src/utils/storage.utils";
import { PDF_BYTES, app, createPatient, db, expectRejects, signUp, uniqueIp, uploadPdf, type TestUser } from "./setup/helpers";

const REQUEST = { requester: "paciente", requestedOn: "2026-05-01" };

function issue(user: TestUser | null, patientId: string, body: unknown = REQUEST) {
    return app.fetch(
        new Request(`http://localhost:3001/api/patients/${patientId}/record-issue`, {
            method: "POST",
            headers: { "content-type": "application/json", "cf-connecting-ip": uniqueIp(), ...(user ? { cookie: user.cookie } : {}) },
            body: JSON.stringify(body),
        })
    );
}

async function addRecord(user: TestUser, patientId: string, overrides: Record<string, unknown> = {}, finalize = true) {
    const { target } = await uploadPdf(user, "clinicalRecord");
    const { id } = await user.caller.clinicalRecord.create({ title: "Sessão", patientId, storageKey: target.storageKey, ...overrides } as any);
    if (finalize) await user.caller.clinicalRecord.finalize({ id });
    return { id, storageKey: target.storageKey };
}

async function issued(user: TestUser, patientId: string, body?: unknown) {
    const build = spyOn(cover, "buildRecordCover");
    try {
        const response = await issue(user, patientId, body);
        expect(response.status).toBe(200);
        const files = unzipSync(new Uint8Array(await response.arrayBuffer()));
        return { response, files, input: build.mock.calls.at(-1)![0] };
    } finally {
        build.mockRestore();
    }
}

describe("emissão do prontuário", () => {
    it("traz finalizados e documentos do paciente; rascunho, teste, modelo e outro paciente ficam fora", async () => {
        const ana = await signUp();
        const patientId = await createPatient(ana, { nome: "Maria José" });
        const other = await createPatient(ana, { nome: "Outra Pessoa" });
        await addRecord(ana, patientId, { title: "Segunda", dateOfService: new Date("2026-03-02T15:00:00Z") });
        await addRecord(ana, patientId, { title: "Primeira", dateOfService: new Date("2026-02-02T15:00:00Z") });
        await addRecord(ana, patientId, { title: "Em rascunho" }, false);
        await addRecord(ana, patientId, { title: "Folha de respostas", category: "teste_psicologico" });
        await addRecord(ana, other, { title: "Do outro" });
        const docFile = await uploadPdf(ana);
        await ana.caller.document.create({ title: "Declaração", patientId, storageKey: docFile.target.storageKey });
        const modelFile = await uploadPdf(ana);
        await ana.caller.document.create({ title: "Modelo", patientId, isTemplate: true, storageKey: modelFile.target.storageKey });

        const { response, files, input } = await issued(ana, patientId);
        expect(response.headers.get("content-disposition")).toMatch(/filename="prontuario-maria-jose-\d{4}-\d{2}-\d{2}\.zip"/);
        expect(response.headers.get("cache-control")).toBe("no-store");
        expect(input.items.map((i) => i.title)).toEqual(["Primeira", "Segunda", "Declaração"]);
        expect(input.omitsTestMaterial).toBe(true);
        for (const item of input.items) expect(files[item.fileName!]).toEqual(PDF_BYTES);
        expect(Object.keys(files)).toHaveLength(4);
        expect(Buffer.from(files["capa-e-indice.pdf"].slice(0, 5)).toString()).toBe("%PDF-");
    });

    it("filtra pelo dia de São Paulo e inclui texto sem arquivo", async () => {
        const ana = await signUp();
        const patientId = await createPatient(ana);
        await addRecord(ana, patientId, { title: "Noite de 10", dateOfService: new Date("2026-03-11T01:00:00Z"), storageKey: undefined, textContent: "Relato" });
        await addRecord(ana, patientId, { title: "Dia 11", dateOfService: new Date("2026-03-11T15:00:00Z") });

        const { input } = await issued(ana, patientId, { ...REQUEST, from: "2026-03-10", to: "2026-03-10" });
        expect(input.items).toHaveLength(1);
        expect(input.items[0]).toMatchObject({ title: "Noite de 10", date: "10/03/2026", text: "Relato", fileName: null });
        expect(input.period).toBe("de 10/03/2026 a 10/03/2026");
    });

    it("registra a emissão uma vez, com quem pediu, sem contar cada item como aberto", async () => {
        const ana = await signUp();
        const patientId = await createPatient(ana);
        await addRecord(ana, patientId);
        await issued(ana, patientId, { requester: "judicial", requestedOn: "2026-04-30" });

        const { items } = await ana.caller.clinicalAccessLog.list({ patientId });
        expect(items).toHaveLength(1);
        expect(items[0]).toMatchObject({ action: "emitiu", requester: "judicial", requestedOn: "2026-04-30", periodFrom: null });
    });

    it("item marcado como material de teste sai e a capa avisa; teste fora do período ou em rascunho não é citado", async () => {
        const ana = await signUp();
        const patientId = await createPatient(ana);
        const march = new Date("2026-03-05T15:00:00Z");
        await addRecord(ana, patientId, { title: "Sessão", dateOfService: march });
        const sheet = await addRecord(ana, patientId, { title: "Folha antiga", category: "outro", dateOfService: march });
        await addRecord(ana, patientId, { title: "Rascunho", category: "teste_psicologico", dateOfService: march }, false);
        await addRecord(ana, patientId, { title: "Antigo", category: "teste_psicologico", dateOfService: new Date("2025-01-05T15:00:00Z") });
        const period = { ...REQUEST, from: "2026-03-01", to: "2026-03-31" };

        expect((await issued(ana, patientId, period)).input.omitsTestMaterial).toBe(false);
        const { input } = await issued(ana, patientId, { ...period, testMaterialIds: [sheet.id] });
        expect(input.items.map((i) => i.title)).toEqual(["Sessão"]);
        expect(input.omitsTestMaterial).toBe(true);
        const { items } = await ana.caller.clinicalAccessLog.list({ patientId });
        expect(items[0]).toMatchObject({ periodFrom: "2026-03-01", periodTo: "2026-03-31" });
    });

    it("falha no meio do arquivo acrescenta uma linha de falha", async () => {
        const ana = await signUp();
        const patientId = await createPatient(ana);
        await addRecord(ana, patientId);
        const read = spyOn(storageService, "readObject").mockRejectedValueOnce(new Error("timeout"));
        const log = spyOn(console, "error").mockImplementation(() => {});
        try {
            const response = await issue(ana, patientId);
            await expectRejects(response.arrayBuffer());
        } finally {
            read.mockRestore();
            log.mockRestore();
        }
        const { items } = await ana.caller.clinicalAccessLog.list({ patientId });
        expect(items.map((i) => i.action).sort()).toEqual(["emissao_falhou", "emitiu"]);
    });

    it("PDF antigo embutido vira arquivo mesmo com maiúsculas, e outro data: não vira texto", async () => {
        const ana = await signUp();
        const patientId = await createPatient(ana);
        const base64 = Buffer.from(PDF_BYTES).toString("base64");
        await ana.caller.document.create({ title: "A antigo", patientId, content: `data:application/PDF;base64,${base64}` });
        await ana.caller.document.create({ title: "B imagem", patientId, content: "data:image/png;base64,AAAA" });
        const { files, input } = await issued(ana, patientId);
        expect(files[input.items[0].fileName!]).toEqual(PDF_BYTES);
        expect(input.items[1]).toMatchObject({ fileName: null, text: null, link: null });
    });

    it("sem conseguir registrar, não entrega o arquivo", async () => {
        const ana = await signUp();
        const patientId = await createPatient(ana);
        await addRecord(ana, patientId);
        const write = spyOn(clinicalAccessLogService, "write").mockRejectedValueOnce(new Error("banco fora"));
        const log = spyOn(console, "error").mockImplementation(() => {});
        try {
            expect((await issue(ana, patientId)).status).toBe(500);
        } finally {
            write.mockRestore();
            log.mockRestore();
        }
    });

    it("arquivo sumido aparece como indisponível na capa", async () => {
        const ana = await signUp();
        const patientId = await createPatient(ana);
        const { storageKey } = await addRecord(ana, patientId);
        await unlink(toLocalFilePath(storageKey));

        const { files, input } = await issued(ana, patientId);
        expect(input.items[0].missing).toBe(true);
        expect(Object.keys(files)).toEqual(["capa-e-indice.pdf"]);
    });

    it("recusa sem sessão, paciente alheio, pedido inválido e prontuário vazio, sem registrar", async () => {
        const ana = await signUp();
        const bia = await signUp();
        const patientId = await createPatient(ana);
        expect((await issue(ana, patientId)).status).toBe(422);
        await addRecord(ana, patientId);

        expect((await issue(null, patientId)).status).toBe(401);
        expect((await issue(bia, patientId)).status).toBe(404);
        for (const body of [
            null,
            { requester: "vizinho", requestedOn: "2026-05-01" },
            { requester: "paciente", requestedOn: "2999-01-01" },
            { ...REQUEST, from: "2026-05-02", to: "2026-05-01" },
        ]) {
            expect((await issue(ana, patientId, body)).status).toBe(400);
        }
        const [{ count }] = (await db.execute(
            sql`select count(*)::int as count from clinical_access_log where patient_id = ${patientId}`
        )) as unknown as { count: number }[];
        expect(count).toBe(0);
    });
});
