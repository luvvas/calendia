/// <reference types="bun" />

import { describe, expect, it } from "bun:test";
import { sql } from "drizzle-orm";
import { PUBLIC_FORM_CALLS } from "../src/routes/form";
import { anonymousCaller, app, createPatient, db, expectTrpcError, signUp, uniqueIp, type TestUser } from "./setup/helpers";

async function rows<T = Record<string, any>>(query: ReturnType<typeof sql>) {
    return (await db.execute(query)) as unknown as T[];
}

async function setFlag(user: TestUser, enabled: boolean) {
    await db.execute(
        sql`insert into feature_flag_override (id, flag_key, psychologist_id, enabled)
            values (${crypto.randomUUID()}, 'formularios', ${user.id}, ${enabled})
            on conflict (flag_key, psychologist_id) do update set enabled = ${enabled}`
    );
}

async function psychologist(name?: string) {
    const user = await signUp(name);
    await setFlag(user, true);
    return user;
}

const INPUT = {
    title: "Diário da semana",
    questions: [
        { id: "q1", type: "texto" as const, label: "Como foi a semana?", required: true },
        { id: "q2", type: "escala" as const, label: "Ansiedade", required: false },
    ],
};

const tokenFrom = (url: string) => url.split("/formulario/")[1];

async function sent(user: TestUser) {
    const patientId = await createPatient(user, { nome: "Davi Fictício" });
    const { id: formId } = await user.caller.form.create(INPUT);
    const request = await user.caller.formRequest.create({ formId, patientId });
    return { patientId, formId, id: request.id, url: request.url, token: tokenFrom(request.url) };
}

function call(path: string, ip: string) {
    return app.fetch(new Request(`http://localhost:3001/trpc/${path}`, { headers: { "cf-connecting-ip": ip } }));
}

describe("formulários da psicóloga", () => {
    it("vem desligado: sem a flag, telas e link do paciente não funcionam", async () => {
        const ana = await signUp();
        await expectTrpcError(ana.caller.form.list(), "FORBIDDEN");
        await setFlag(ana, true);
        const { token } = await sent(ana);
        const anon = await anonymousCaller();
        expect((await anon.publicForm.open({ token })).title).toBe("Diário da semana");
        await setFlag(ana, false);
        await expectTrpcError(anon.publicForm.open({ token }), "NOT_FOUND");
        await expectTrpcError(anon.publicForm.answer({ token, answers: { q1: "x" } }), "NOT_FOUND");
    });

    it("cria, edita, duplica, arquiva e desarquiva", async () => {
        const ana = await psychologist();
        const patientId = await createPatient(ana);
        const { id } = await ana.caller.form.create(INPUT);
        await ana.caller.form.update({ id, title: "Diário novo", questions: INPUT.questions.slice(0, 1) });
        expect(await ana.caller.form.getById({ id })).toMatchObject({ title: "Diário novo", questions: [INPUT.questions[0]] });

        const copy = await ana.caller.form.duplicate({ id });
        expect(await ana.caller.form.getById(copy)).toMatchObject({ title: "Diário novo (cópia)", questions: [INPUT.questions[0]] });

        await ana.caller.form.setArchived({ id, archived: true });
        const listed = (await ana.caller.form.list()).find((f) => f.id === id);
        expect(listed?.archivedAt).toBeInstanceOf(Date);
        expect(listed?.questionCount).toBe(1);
        await expectTrpcError(ana.caller.formRequest.create({ formId: id, patientId }), "PRECONDITION_FAILED");
        await ana.caller.form.setArchived({ id, archived: false });
        expect((await ana.caller.formRequest.create({ formId: id, patientId })).url).toContain("/formulario/");
    });

    it("uma psicóloga não vê, muda nem envia nada da outra", async () => {
        const ana = await psychologist();
        const bia = await psychologist();
        const { patientId, formId, id } = await sent(ana);
        const own = await bia.caller.form.create(INPUT);

        expect((await bia.caller.form.list()).map((f) => f.id)).toEqual([own.id]);
        await expectTrpcError(bia.caller.form.getById({ id: formId }), "NOT_FOUND");
        await expectTrpcError(bia.caller.form.update({ id: formId, ...INPUT }), "NOT_FOUND");
        await expectTrpcError(bia.caller.form.duplicate({ id: formId }), "NOT_FOUND");
        await expectTrpcError(bia.caller.form.setArchived({ id: formId, archived: true }), "NOT_FOUND");
        await expectTrpcError(bia.caller.formRequest.create({ formId: own.id, patientId }), "FORBIDDEN");
        await expectTrpcError(
            bia.caller.formRequest.create({ formId, patientId: await createPatient(bia) }),
            "NOT_FOUND"
        );
        expect(await bia.caller.formRequest.list({ patientId })).toEqual([]);
        await expectTrpcError(bia.caller.formRequest.getById({ id }), "NOT_FOUND");
        await expectTrpcError(bia.caller.formRequest.renewLink({ id }), "NOT_FOUND");
        expect((await ana.caller.formRequest.list({ patientId }))[0].status).toBe("aguardando");
    });
});

describe("resposta do paciente", () => {
    it("responde uma vez só; no banco ficam o hash do link e a resposta cifrada", async () => {
        const ana = await psychologist("Ana Beatriz Souza");
        const { patientId, id, url, token } = await sent(ana);
        const anon = await anonymousCaller();

        const opened = await anon.publicForm.open({ token });
        expect(opened).toEqual({ psychologistName: "Ana Beatriz Souza", title: INPUT.title, questions: INPUT.questions });
        expect(url + JSON.stringify(opened)).not.toContain("Davi");

        await expectTrpcError(anon.publicForm.answer({ token, answers: { q2: 3 } }), "BAD_REQUEST");
        const tooLong = await expectTrpcError(
            anon.publicForm.answer({ token, answers: { q1: "a".repeat(2001) } }),
            "BAD_REQUEST"
        );
        expect(tooLong.message).toBe("Confira as respostas e tente enviar de novo.");
        const attempts = await Promise.allSettled(
            [7, 8].map((q2) => anon.publicForm.answer({ token, answers: { q1: "Semana difícil", q2 } }))
        );
        expect(attempts.filter((a) => a.status === "fulfilled").length).toBe(1);

        await expectTrpcError(anon.publicForm.open({ token }), "PRECONDITION_FAILED");
        await expectTrpcError(anon.publicForm.answer({ token, answers: { q1: "de novo" } }), "PRECONDITION_FAILED");
        await expectTrpcError(ana.caller.formRequest.renewLink({ id }), "PRECONDITION_FAILED");

        const [raw] = await rows(sql`select token_hash, answers from form_request where id = ${id}`);
        expect(raw.token_hash).not.toBe(token);
        expect(raw.answers).toStartWith("v1:");

        const [listed] = await ana.caller.formRequest.list({ patientId });
        expect(listed).toMatchObject({ id, title: INPUT.title, status: "respondido" });
        expect(JSON.stringify(listed)).not.toContain("Semana difícil");
        const read = await ana.caller.formRequest.getById({ id });
        expect(read.answers?.q1).toBe("Semana difícil");
        expect([7, 8]).toContain(read.answers?.q2 as number);
    });

    it("editar o formulário não muda o que já foi enviado", async () => {
        const ana = await psychologist();
        const { formId, id, token } = await sent(ana);
        await ana.caller.form.update({ id: formId, title: "Outro", questions: [{ ...INPUT.questions[0], id: "novo", label: "Mudou" }] });
        const anon = await anonymousCaller();
        await anon.publicForm.answer({ token, answers: { q1: "ok" } });
        expect(await ana.caller.formRequest.getById({ id })).toMatchObject({ ...INPUT, answers: { q1: "ok" } });
    });

    it("link expirado é recusado; gerar outro reabre e invalida o anterior", async () => {
        const ana = await psychologist();
        const { patientId, id, token } = await sent(ana);
        await db.execute(sql`update form_request set expires_at = now() - interval '1 day' where id = ${id}`);
        const anon = await anonymousCaller();
        await expectTrpcError(anon.publicForm.open({ token }), "PRECONDITION_FAILED");
        await expectTrpcError(anon.publicForm.answer({ token, answers: { q1: "x" } }), "PRECONDITION_FAILED");
        expect((await ana.caller.formRequest.list({ patientId }))[0].status).toBe("expirado");

        const renewed = await ana.caller.formRequest.renewLink({ id });
        const days = (renewed.expiresAt.getTime() - Date.now()) / 86_400_000;
        expect(Math.round(days)).toBe(7);
        await expectTrpcError(anon.publicForm.open({ token }), "NOT_FOUND");
        await anon.publicForm.answer({ token: tokenFrom(renewed.url), answers: { q1: "x" } });
        expect((await ana.caller.formRequest.list({ patientId })).map((r) => r.status)).toEqual(["respondido"]);
    });

    it("limita chamadas por IP mesmo em lote", async () => {
        const ip = uniqueIp();
        const input = encodeURIComponent(JSON.stringify(Object.fromEntries(Array.from({ length: 10 }, (_, i) => [i, { json: { token: "x" } }]))));
        const batch = `${Array(10).fill("publicForm.open").join(",")}?batch=1&input=${input}`;
        for (let i = 0; i < PUBLIC_FORM_CALLS / 10; i++) expect((await call(batch, ip)).status).toBe(404);
        const single = `publicForm.open?input=${encodeURIComponent(JSON.stringify({ json: { token: "x" } }))}`;
        expect((await call(single, ip)).status).toBe(429);
        expect((await call(single, uniqueIp())).status).toBe(404);
    });
});

it("exportação traz formulários e respostas da própria conta, e excluir a conta apaga tudo", async () => {
    const ana = await psychologist();
    const bia = await psychologist();
    const a = await sent(ana);
    await sent(bia);
    await (await anonymousCaller()).publicForm.answer({ token: a.token, answers: { q1: "Só da Ana" } });

    const exported = await ana.caller.psychologist.exportData();
    expect(exported.forms.map((f) => f.id)).toEqual([a.formId]);
    expect(exported.formRequests).toMatchObject([{ id: a.id, patientId: a.patientId, answers: { q1: "Só da Ana" } }]);
    expect(JSON.stringify(exported)).not.toContain("tokenHash");
    expect(JSON.stringify(await bia.caller.psychologist.exportData())).not.toContain("Só da Ana");

    await ana.caller.psychologist.deleteAccount();
    for (const table of ["form", "form_request"]) {
        const [count] = await rows<{ n: number }>(sql`select count(*)::int as n from ${sql.identifier(table)} where psychologist_id = ${ana.id}`);
        expect(count.n).toBe(0);
    }
});
