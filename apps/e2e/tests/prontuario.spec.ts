import { readFile } from "fs/promises";
import { unzipSync } from "fflate";
import { expect, test, trpc } from "./fixtures";

const PDF = Buffer.from("%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n");

test("registro de prontuário: rascunho, anexo em PDF e assinatura", async ({ page, psychologist }) => {
    const { id } = await trpc<{ id: string }>(page, "patient.create", { nome: "Carla Registro" });

    await page.goto(`/pacientes/${id}`);
    await expect(page.getByRole("heading", { name: "Carla Registro" })).toBeVisible();
    await expect(page.getByText("Nenhum registro encontrado")).toBeVisible();

    await page.getByRole("button", { name: "Novo Registro" }).click();
    const sheet = page.getByRole("dialog");
    await sheet.getByLabel("Título (opcional)").fill("Ev");
    await sheet.getByRole("button", { name: /Salvar|Criar/ }).click();
    await expect(sheet.getByText("Título deve ter pelo menos 3 caracteres")).toBeVisible();

    await sheet.getByLabel("Título (opcional)").fill("Evolução sessão 1");
    await expect(sheet.getByLabel("Data do atendimento")).not.toHaveValue("");
    await sheet.getByLabel("Data do atendimento").fill("01/01/2099");
    await sheet.getByRole("button", { name: /Salvar|Criar/ }).click();
    await expect(sheet.getByText("A data não pode ser no futuro")).toBeVisible();
    await sheet.getByLabel("Data do atendimento").fill("10/03/2026");
    await sheet.locator("#pdfFile").setInputFiles({ name: "sessao-1.pdf", mimeType: "application/pdf", buffer: PDF });
    await sheet.getByRole("button", { name: /Salvar|Criar/ }).click();
    await expect(page.getByText("Registro criado com sucesso!")).toBeVisible();

    const card = page.getByRole("article").filter({ hasText: "Evolução sessão 1" });
    await expect(card.getByText("Rascunho")).toBeVisible();
    await expect(card.getByText(/10 de março, 2026/)).toBeVisible();

    const pdfResponse = page.waitForResponse((r) => r.url().includes("/api/storage/local-download/"));
    await card.getByRole("button", { name: "Abrir" }).click();
    await expect(page.getByTitle("Evolução sessão 1")).toBeVisible();
    const pdf = await pdfResponse;
    expect(pdf.status()).toBe(200);
    expect(pdf.headers()["content-type"]).toBe("application/pdf");
    await page.getByRole("button", { name: "Voltar à Linha do Tempo" }).click();

    await page.getByRole("button", { name: "Mais opções" }).click();
    await page.getByRole("menuitem", { name: "Registro de acessos" }).click();
    const accessLog = page.getByRole("dialog", { name: "Registro de acessos" });
    await expect(accessLog.getByRole("listitem")).toHaveCount(1);
    await expect(accessLog.getByRole("listitem")).toContainText("Evolução sessão 1");
    await accessLog.getByRole("button", { name: "Fechar" }).click();

    await card.getByRole("button", { name: "Assinar" }).click();
    await expect(page.getByText("Registro assinado!")).toBeVisible();
    await expect(card.getByText("Assinado")).toBeVisible();
    await expect(card.getByRole("button", { name: "Assinar" })).toHaveCount(0);

    await page.getByRole("button", { name: "Mais opções" }).click();
    await page.getByRole("menuitem", { name: "Emitir prontuário" }).click();
    const issue = page.getByRole("dialog", { name: "Emitir prontuário" });
    await expect(issue.getByRole("checkbox", { name: /Evolução sessão 1/ })).toBeChecked();
    const downloading = page.waitForEvent("download");
    await issue.getByRole("button", { name: "Emitir e baixar" }).click();
    const download = await downloading;
    expect(download.suggestedFilename()).toMatch(/^prontuario-carla-registro-\d{4}-\d{2}-\d{2}\.zip$/);
    const files = unzipSync(new Uint8Array(await readFile(await download.path())));
    expect(Object.keys(files).sort()).toEqual([
        "capa-e-indice.pdf",
        expect.stringMatching(/^prontuario\/2026-03-10-evolucao-sessao-1-.+\.pdf$/),
    ]);

    await page.getByRole("button", { name: "Mais opções" }).click();
    await page.getByRole("menuitem", { name: "Registro de acessos" }).click();
    await expect(accessLog.getByText("Prontuário emitido", { exact: true })).toBeVisible();
});

test("evolução escrita no sistema: aviso de vazio, edição, leitura, assinatura e exclusão", async ({ page, psychologist }) => {
    const { id } = await trpc<{ id: string }>(page, "patient.create", { nome: "Dora Texto" });
    await trpc(page, "clinicalRecord.create", { title: "Rascunho vazio", patientId: id });
    await page.goto(`/pacientes/${id}`);
    const cardOf = (title: string | RegExp) => page.getByRole("article").filter({ hasText: title });
    const sheet = page.getByRole("dialog");

    const empty = cardOf("Rascunho vazio");
    await expect(empty.getByText("Sem texto nem PDF.")).toBeVisible();
    await expect(empty.getByRole("button", { name: "Assinar" })).toHaveCount(0);
    await empty.getByRole("button", { name: "Excluir" }).click();
    await expect(page.getByText("Rascunho excluído.")).toBeVisible();
    await expect(empty).toHaveCount(0);

    await page.getByRole("button", { name: "Novo Registro" }).click();
    await sheet.getByRole("button", { name: "Salvar rascunho" }).click();
    await expect(sheet.getByText("Escreva o texto ou anexe um PDF.")).toBeVisible();
    await sheet.getByLabel("Data do atendimento").fill("10/03/2026");
    await sheet.getByLabel("O que você quer registrar?").fill("Primeira linha\nSegunda linha");
    await sheet.getByRole("button", { name: "Salvar rascunho" }).click();
    await expect(sheet).toHaveCount(0);

    const card = cardOf(/ de 11\/03\/2026/);
    await cardOf(/ de 10\/03\/2026/).getByRole("button", { name: "Editar" }).click();
    await expect(sheet.getByLabel("O que você quer registrar?")).toHaveValue("Primeira linha\nSegunda linha");
    await sheet.getByLabel("O que você quer registrar?").fill("Texto corrigido");
    page.removeAllListeners("dialog");
    page.once("dialog", (dialog) => dialog.dismiss());
    await page.keyboard.press("Escape");
    page.on("dialog", (dialog) => dialog.accept());
    await expect(sheet.getByLabel("O que você quer registrar?")).toHaveValue("Texto corrigido");
    await sheet.getByLabel("Data do atendimento").fill("11/03/2026");
    await sheet.locator("#pdfFile").setInputFiles({ name: "nota.txt", mimeType: "text/plain", buffer: Buffer.from("x") });
    await expect(sheet.getByText("Por favor, selecione apenas arquivos PDF.")).toBeVisible();
    await sheet.getByRole("button", { name: "Tirar arquivo" }).click();
    await sheet.getByRole("button", { name: "Salvar rascunho" }).click();
    await expect(page.getByText("Registro atualizado!")).toBeVisible();

    await card.getByRole("button", { name: "Abrir" }).click();
    await expect(page.getByRole("article")).toHaveText("Texto corrigido");
    await page.getByRole("button", { name: "Voltar à Linha do Tempo" }).click();

    await page.route("**/trpc/clinicalRecord.finalize**", async (route) => {
        await new Promise((resolve) => setTimeout(resolve, 1500));
        await route.continue();
    });
    await card.getByRole("button", { name: "Assinar" }).click();
    await card.getByRole("button", { name: "Abrir" }).click();
    await expect(page.getByText("Rascunho", { exact: true })).toBeVisible();
    await expect(page.getByText("Assinado", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Voltar à Linha do Tempo" }).click();
    await expect(card.getByText("Assinado")).toBeVisible();
    await expect(card.getByRole("button", { name: "Editar" })).toHaveCount(0);
    await expect(card.getByRole("button", { name: "Excluir" })).toHaveCount(0);
});

test("paciente inexistente mostra a tela de não encontrado", async ({ page, psychologist }) => {
    await page.goto("/pacientes/nao-existe");
    await expect(page.getByText("Paciente não encontrado")).toBeVisible();
    await page.getByRole("button", { name: "Voltar para Pacientes" }).click();
    await expect(page).toHaveURL(/\/pacientes$/);
});
