/// <reference types="bun" />

import { describe, expect, it, spyOn } from "bun:test";
import { existsSync } from "fs";
import { sql } from "drizzle-orm";
import { storageService } from "../src/services/storage.service";
import { toLocalFilePath } from "../src/utils/storage.utils";
import { createAppointment, createPatient, db, expectTrpcError, get, signUp, uploadPdf } from "./setup/helpers";

async function rows<T = Record<string, any>>(query: ReturnType<typeof sql>) {
    return (await db.execute(query)) as unknown as T[];
}

describe("prontuário no banco real", () => {
    it("nasce rascunho, categoria padrão evolucao, título e texto cifrados", async () => {
        const ana = await signUp();
        const p = await createPatient(ana);
        const { id } = await ana.caller.clinicalRecord.create({ title: "Sessão 1", patientId: p, textContent: "Relato sensível" });

        const [raw] = await rows(sql`select title, text_content, status, category, locked_at from clinical_record where id = ${id}`);
        expect(raw.status).toBe("draft");
        expect(raw.category).toBe("evolucao");
        expect(raw.locked_at).toBeNull();
        expect(raw.title).toStartWith("v1:");
        expect(raw.text_content).toStartWith("v1:");

        const read = await ana.caller.clinicalRecord.getById({ id });
        expect(read?.textContent).toBe("Relato sensível");
    });

    it("rascunho pode ser editado e excluído", async () => {
        const ana = await signUp();
        const p = await createPatient(ana);
        const { id } = await ana.caller.clinicalRecord.create({ title: "Rascunho", patientId: p });
        await ana.caller.clinicalRecord.update({ id, textContent: "Revisado" });
        expect((await ana.caller.clinicalRecord.getById({ id }))?.textContent).toBe("Revisado");
        await ana.caller.clinicalRecord.delete({ id });
        expect(await ana.caller.clinicalRecord.getById({ id })).toBeNull();
    });

    it("finalizado fica travado: editar e excluir são FORBIDDEN; finalizar de novo é idempotente", async () => {
        const ana = await signUp();
        const p = await createPatient(ana);
        const { id } = await ana.caller.clinicalRecord.create({ title: "Final", patientId: p, textContent: "Original" });
        await ana.caller.clinicalRecord.finalize({ id });

        const [first] = await rows(sql`select status, locked_at from clinical_record where id = ${id}`);
        expect(first.status).toBe("finalized");
        expect(first.locked_at).not.toBeNull();

        await expectTrpcError(ana.caller.clinicalRecord.update({ id, textContent: "Adulterado" }), "FORBIDDEN");
        await expectTrpcError(ana.caller.clinicalRecord.delete({ id }), "FORBIDDEN");
        await ana.caller.clinicalRecord.finalize({ id });

        const [second] = await rows(sql`select locked_at from clinical_record where id = ${id}`);
        expect(new Date(second.locked_at).getTime()).toBe(new Date(first.locked_at).getTime());
        expect((await ana.caller.clinicalRecord.getById({ id }))?.textContent).toBe("Original");
    });

    it("finalizar inexistente é NOT_FOUND; editar inexistente é FORBIDDEN", async () => {
        const ana = await signUp();
        await expectTrpcError(ana.caller.clinicalRecord.finalize({ id: "nao-existe" }), "NOT_FOUND");
        await expectTrpcError(ana.caller.clinicalRecord.update({ id: "nao-existe", title: "x" }), "FORBIDDEN");
    });

    it("lista por paciente", async () => {
        const ana = await signUp();
        const p1 = await createPatient(ana);
        const p2 = await createPatient(ana);
        await ana.caller.clinicalRecord.create({ title: "Do 1", patientId: p1 });
        await ana.caller.clinicalRecord.create({ title: "Do 2", patientId: p2 });
        expect((await ana.caller.clinicalRecord.list({ patientId: p1 })).map((r) => r.title)).toEqual(["Do 1"]);
    });

    it("PDF anexado é lido pela URL de storage e apagado com o rascunho", async () => {
        const ana = await signUp();
        const p = await createPatient(ana);
        const { target } = await uploadPdf(ana, "clinicalRecord");
        const { id } = await ana.caller.clinicalRecord.create({ title: "Com PDF", patientId: p, storageKey: target.storageKey });

        const read = await ana.caller.clinicalRecord.getDownloadUrl({ id });
        expect((await get(read!.url!)).status).toBe(200);

        await ana.caller.clinicalRecord.delete({ id });
        expect(existsSync(toLocalFilePath(target.storageKey))).toBe(false);
    });

    it("não assina registro vazio; com texto ou com PDF assina", async () => {
        const ana = await signUp();
        const p = await createPatient(ana);
        const { id } = await ana.caller.clinicalRecord.create({ title: "Vazio", patientId: p });
        await expectTrpcError(ana.caller.clinicalRecord.finalize({ id }), "BAD_REQUEST");
        await ana.caller.clinicalRecord.update({ id, textContent: "   " });
        await expectTrpcError(ana.caller.clinicalRecord.finalize({ id }), "BAD_REQUEST");
        const [row] = await rows(sql`select status, locked_at from clinical_record where id = ${id}`);
        expect(row).toMatchObject({ status: "draft", locked_at: null });

        await ana.caller.clinicalRecord.update({ id, textContent: "Relato" });
        await ana.caller.clinicalRecord.finalize({ id });
        const { target } = await uploadPdf(ana, "clinicalRecord");
        const pdf = await ana.caller.clinicalRecord.create({ title: "PDF", patientId: p, storageKey: target.storageKey });
        await ana.caller.clinicalRecord.finalize({ id: pdf.id });
        expect((await ana.caller.clinicalRecord.list({ patientId: p })).map((r) => r.status)).toEqual(["finalized", "finalized"]);
    });

    it("a lista diz se há texto e arquivo, sem trazer o texto", async () => {
        const ana = await signUp();
        const p = await createPatient(ana);
        const { id } = await ana.caller.clinicalRecord.create({ title: "Sessão", patientId: p });
        const summary = async () => (await ana.caller.clinicalRecord.list({ patientId: p }))[0]!;
        expect(await summary()).toMatchObject({ hasText: false, hasFile: false });
        await ana.caller.clinicalRecord.update({ id, textContent: "Relato sensível" });
        expect(await summary()).toMatchObject({ hasText: true, hasFile: false });
        expect(JSON.stringify(await summary())).not.toContain("Relato");
        await ana.caller.clinicalRecord.update({ id, textContent: "" });
        expect(await summary()).toMatchObject({ hasText: false });
    });

    it("trocar ou remover o PDF do rascunho apaga o arquivo anterior; editar o texto mantém", async () => {
        const ana = await signUp();
        const p = await createPatient(ana);
        const first = (await uploadPdf(ana, "clinicalRecord")).target.storageKey;
        const second = (await uploadPdf(ana, "clinicalRecord")).target.storageKey;
        const stored = () => [first, second].map((key) => existsSync(toLocalFilePath(key)));
        const { id } = await ana.caller.clinicalRecord.create({ title: "PDF", patientId: p, storageKey: first, fileName: "a.pdf" });

        await ana.caller.clinicalRecord.update({ id, textContent: "Texto", removeFile: false });
        expect(stored()).toEqual([true, true]);
        await ana.caller.clinicalRecord.update({ id, storageKey: second, removeFile: true });
        expect(stored()).toEqual([false, true]);
        await ana.caller.clinicalRecord.update({ id, removeFile: true });
        expect(stored()).toEqual([false, false]);
        expect(await ana.caller.clinicalRecord.getById({ id })).toMatchObject({ storageKey: null, fileName: null, textContent: "Texto" });
    });

    it("excluir o rascunho mantém o arquivo usado por outro item", async () => {
        const ana = await signUp();
        const p = await createPatient(ana);
        const { storageKey } = (await uploadPdf(ana, "clinicalRecord")).target;
        const { id } = await ana.caller.clinicalRecord.create({ title: "Um", patientId: p, storageKey });
        await ana.caller.clinicalRecord.create({ title: "Dois", patientId: p, storageKey });
        await ana.caller.clinicalRecord.delete({ id });
        expect(existsSync(toLocalFilePath(storageKey))).toBe(true);
    });

    it("editar e assinar ao mesmo tempo nunca altera um registro já assinado", async () => {
        const ana = await signUp();
        const p = await createPatient(ana);
        const { id } = await ana.caller.clinicalRecord.create({ title: "Corrida", patientId: p, textContent: "Original" });
        const [edit] = await Promise.allSettled([
            ana.caller.clinicalRecord.update({ id, textContent: "Editado" }),
            ana.caller.clinicalRecord.finalize({ id }),
        ]);
        const record = await ana.caller.clinicalRecord.getById({ id });
        expect(record?.status).toBe("finalized");
        expect(record?.textContent).toBe(edit.status === "fulfilled" ? "Editado" : "Original");
    });

    it("se o PDF não pode ser apagado, excluir e remover avisam e não mudam o rascunho", async () => {
        const ana = await signUp();
        const p = await createPatient(ana);
        const { storageKey } = (await uploadPdf(ana, "clinicalRecord")).target;
        const { id } = await ana.caller.clinicalRecord.create({ title: "PDF", patientId: p, storageKey });
        const remove = spyOn(storageService, "deleteObject").mockRejectedValue(new Error("indisponível"));
        const log = spyOn(console, "error").mockImplementation(() => {});
        try {
            await expectTrpcError(ana.caller.clinicalRecord.delete({ id }), "INTERNAL_SERVER_ERROR");
            await expectTrpcError(ana.caller.clinicalRecord.update({ id, removeFile: true }), "INTERNAL_SERVER_ERROR");
        } finally {
            remove.mockRestore();
            log.mockRestore();
        }
        expect((await ana.caller.clinicalRecord.getById({ id }))?.storageKey).toBe(storageKey);
        await ana.caller.clinicalRecord.delete({ id });
        expect(existsSync(toLocalFilePath(storageKey))).toBe(false);
    });

    it("registro que não decripta é sinalizado e não pode ser editado nem assinado", async () => {
        const ana = await signUp();
        const p = await createPatient(ana);
        const { id } = await ana.caller.clinicalRecord.create({ title: "Chave", patientId: p, textContent: "Relato" });
        expect((await ana.caller.clinicalRecord.getById({ id }))?.isUnreadable).toBe(false);
        const other = `v1:${Buffer.alloc(12, 1).toString("base64")}:${Buffer.alloc(16, 2).toString("base64")}:${Buffer.from("outra chave").toString("base64")}`;
        await db.execute(sql`update clinical_record set text_content = ${other} where id = ${id}`);

        expect((await ana.caller.clinicalRecord.getById({ id }))?.isUnreadable).toBe(true);
        await expectTrpcError(ana.caller.clinicalRecord.update({ id, title: "Novo" }), "PRECONDITION_FAILED");
        await expectTrpcError(ana.caller.clinicalRecord.finalize({ id }), "PRECONDITION_FAILED");
        const [row] = await rows(sql`select text_content, status from clinical_record where id = ${id}`);
        expect(row).toMatchObject({ text_content: other, status: "draft" });
    });

    it("lacuna conhecida: aceita agendamento de outro paciente da mesma psicóloga", async () => {
        const ana = await signUp();
        const p1 = await createPatient(ana);
        const p2 = await createPatient(ana);
        const appointmentOfP2 = await createAppointment(ana, p2);
        const { id } = await ana.caller.clinicalRecord.create({ title: "Cruzado", patientId: p1, appointmentId: appointmentOfP2 });
        expect((await ana.caller.clinicalRecord.getById({ id }))?.appointmentId).toBe(appointmentOfP2);
    });
});
