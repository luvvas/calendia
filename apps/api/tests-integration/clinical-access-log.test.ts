/// <reference types="bun" />

import { describe, expect, it, spyOn } from "bun:test";
import { clinicalAccessLogService, CLINICAL_ACCESS_PAGE_SIZE } from "../src/services/clinical-access-log.service";
import { authRequest, callerForCookie, cookieFrom, createPatient, PASSWORD, signUp, uploadPdf, type TestUser } from "./setup/helpers";

async function withItems(user: TestUser) {
    const patientId = await createPatient(user);
    const recordFile = await uploadPdf(user, "clinicalRecord");
    const documentFile = await uploadPdf(user);
    const record = await user.caller.clinicalRecord.create({
        title: "Evolução sigilosa",
        patientId,
        storageKey: recordFile.target.storageKey,
    });
    const doc = await user.caller.document.create({
        title: "Contrato",
        patientId,
        storageKey: documentFile.target.storageKey,
    });
    return { patientId, recordId: record.id, docId: doc.id };
}

describe("registro de acesso ao prontuário", () => {
    it("abrir gera uma linha por item, mesmo com as duas chamadas da tela", async () => {
        const ana = await signUp();
        const { patientId, recordId, docId } = await withItems(ana);

        await Promise.all([
            ana.caller.document.getById({ id: docId }),
            ana.caller.document.getDownloadUrl({ id: docId }),
        ]);
        await ana.caller.clinicalRecord.getDownloadUrl({ id: recordId });
        await ana.caller.clinicalRecord.getById({ id: recordId });

        const { items, nextCursor } = await ana.caller.clinicalAccessLog.list({ patientId });
        expect(items.map((i) => [i.resourceType, i.title, i.action]).sort()).toEqual([
            ["documento", "Contrato", "abriu"],
            ["prontuario", "Evolução sigilosa", "abriu"],
        ]);
        expect(nextCursor).toBeNull();
    });

    it("outro login da mesma conta gera a própria linha", async () => {
        const ana = await signUp();
        const { patientId, recordId } = await withItems(ana);
        await ana.caller.clinicalRecord.getById({ id: recordId });

        const login = await authRequest("/api/auth/sign-in/email", { email: ana.email, password: PASSWORD });
        const other = await callerForCookie(cookieFrom(login));
        await other.clinicalRecord.getById({ id: recordId });

        expect((await ana.caller.clinicalAccessLog.list({ patientId })).items).toHaveLength(2);
    });

    it("listar, documento sem paciente e item sem arquivo pedido por URL não geram linha", async () => {
        const ana = await signUp();
        const { patientId } = await withItems(ana);
        const generic = await ana.caller.document.create({ title: "Modelo" });
        const textOnly = await ana.caller.clinicalRecord.create({ title: "Só texto", patientId, textContent: "x" });
        const write = spyOn(clinicalAccessLogService, "write");
        try {
            await ana.caller.clinicalRecord.list({ patientId });
            await ana.caller.document.list({ patientId });
            await ana.caller.document.getById({ id: generic.id });
            await ana.caller.clinicalRecord.getDownloadUrl({ id: textOnly.id });
            expect(write).not.toHaveBeenCalled();
        } finally {
            write.mockRestore();
        }
    });

    it("outra psicóloga não gera linha nem lê o registro", async () => {
        const ana = await signUp();
        const bia = await signUp();
        const { patientId, recordId, docId } = await withItems(ana);

        await bia.caller.clinicalRecord.getById({ id: recordId });
        await bia.caller.document.getDownloadUrl({ id: docId });
        expect((await ana.caller.clinicalAccessLog.list({ patientId })).items).toEqual([]);

        await ana.caller.clinicalRecord.getById({ id: recordId });
        expect((await bia.caller.clinicalAccessLog.list({ patientId })).items).toEqual([]);
    });

    it("falha ao gravar não impede a leitura e a próxima abertura tenta de novo", async () => {
        const ana = await signUp();
        const { patientId, recordId } = await withItems(ana);
        const write = spyOn(clinicalAccessLogService, "write").mockRejectedValueOnce(new Error("banco fora"));
        const log = spyOn(console, "error").mockImplementation(() => {});
        try {
            expect((await ana.caller.clinicalRecord.getById({ id: recordId }))?.title).toBe("Evolução sigilosa");
            expect(log).toHaveBeenCalledTimes(1);
        } finally {
            write.mockRestore();
            log.mockRestore();
        }
        await ana.caller.clinicalRecord.getById({ id: recordId });
        expect((await ana.caller.clinicalAccessLog.list({ patientId })).items).toHaveLength(1);
    });

    it("excluir o item mantém a linha; excluir o paciente apaga", async () => {
        const ana = await signUp();
        const { patientId, recordId } = await withItems(ana);
        await ana.caller.clinicalRecord.getById({ id: recordId });
        await ana.caller.clinicalRecord.delete({ id: recordId });

        const [item] = (await ana.caller.clinicalAccessLog.list({ patientId })).items;
        expect(item.title).toBeNull();

        await ana.caller.patient.delete({ id: patientId });
        expect((await ana.caller.clinicalAccessLog.list({ patientId })).items).toEqual([]);
    });

    it("documento movido para outro paciente registra no novo e some do título antigo", async () => {
        const ana = await signUp();
        const { patientId, docId } = await withItems(ana);
        const otherPatientId = await createPatient(ana);
        await ana.caller.document.getById({ id: docId });
        await ana.caller.document.update({ id: docId, patientId: otherPatientId, title: "Laudo da outra pessoa" });
        await ana.caller.document.getById({ id: docId });

        expect((await ana.caller.clinicalAccessLog.list({ patientId })).items.map((i) => i.title)).toEqual([null]);
        expect((await ana.caller.clinicalAccessLog.list({ patientId: otherPatientId })).items.map((i) => i.title)).toEqual([
            "Laudo da outra pessoa",
        ]);
    });

    it("pagina sem repetir nem pular, mesmo com horários iguais", async () => {
        const ana = await signUp();
        const patientId = await createPatient(ana);
        const createdAt = new Date();
        const total = CLINICAL_ACCESS_PAGE_SIZE + 5;
        for (let i = 0; i < total; i++) {
            await clinicalAccessLogService.write({
                id: crypto.randomUUID(),
                psychologistId: ana.id,
                patientId,
                resourceType: "prontuario",
                resourceId: `item-${i}`,
                action: "abriu",
                createdAt,
            });
        }

        const first = await ana.caller.clinicalAccessLog.list({ patientId });
        expect(first.items).toHaveLength(CLINICAL_ACCESS_PAGE_SIZE);
        const second = await ana.caller.clinicalAccessLog.list({ patientId, cursor: first.nextCursor });
        expect(second.nextCursor).toBeNull();
        expect(new Set([...first.items, ...second.items].map((i) => i.id)).size).toBe(total);
    });
});
