import { expect, setFlagFor, test, trpc } from "./fixtures";

test("cadastro de paciente leva à aba que tem o erro", async ({ page, psychologist }) => {
    await page.goto("/pacientes");
    await page.locator("#btn-new-patient").click();
    const sheet = page.getByRole("dialog");
    await sheet.getByLabel("Nome Completo *").fill("Lia Aba");
    await sheet.getByLabel("CPF").fill("123");
    await sheet.getByRole("tab", { name: "Contrato" }).click();
    await sheet.getByRole("button", { name: "Salvar Cadastro" }).click();
    await expect(sheet.getByRole("tab", { name: "Identidade" })).toHaveAttribute("aria-selected", "true");
    await expect(sheet.getByText("CPF inválido")).toBeVisible();
});

test("fechar um formulário preenchido pede confirmação", async ({ page, psychologist }) => {
    await page.goto("/pacientes");
    page.removeAllListeners("dialog");
    const asked: string[] = [];
    let accept = false;
    page.on("dialog", (dialog) => {
        asked.push(dialog.message());
        return accept ? dialog.accept() : dialog.dismiss();
    });

    const sheet = page.getByRole("dialog");
    await page.locator("#btn-new-patient").click();
    await expect(sheet).toBeVisible();
    await page.mouse.click(5, 400);
    await expect(sheet).toBeHidden();
    expect(asked).toEqual([]);

    await page.locator("#btn-new-patient").click();
    await sheet.getByLabel("Nome Completo *").fill("Rascunho");
    await page.mouse.click(5, 400);
    await expect.poll(() => asked.length).toBe(1);
    await expect(sheet.getByLabel("Nome Completo *")).toHaveValue("Rascunho");

    accept = true;
    await page.keyboard.press("Escape");
    await expect(sheet).toBeHidden();

    await page.goto("/agendamento");
    await page.locator("#btn-new-appointment").click();
    await expect(sheet.getByLabel("Início")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(sheet).toBeHidden();
    expect(asked).toHaveLength(2);
});

test("mudança feita só com botões também pede confirmação", async ({ page, psychologist }) => {
    await setFlagFor(page, "formularios", true);
    await page.goto("/formularios");
    page.removeAllListeners("dialog");
    let asked = 0;
    page.on("dialog", (dialog) => {
        asked += 1;
        return dialog.dismiss();
    });
    await page.getByRole("button", { name: "Novo Formulário" }).click();
    const sheet = page.getByRole("dialog");
    await sheet.getByRole("button", { name: "Adicionar pergunta" }).click();
    await page.keyboard.press("Escape");
    await expect.poll(() => asked).toBe(1);
    await expect(sheet).toBeVisible();
});

test("busca de paciente no agendamento ignora acentos e aceita teclado", async ({ page, psychologist }) => {
    for (const nome of ["Vítor Reis", "Ágata Lima", "Bruno Sá"]) await trpc(page, "patient.create", { nome });
    await page.goto("/agendamento");
    await page.locator("#btn-new-appointment").click();
    const sheet = page.getByRole("dialog");
    await sheet.getByRole("combobox", { name: "Paciente" }).click();
    await expect(page.getByRole("option")).toHaveText(["Ágata Lima", "Bruno Sá", "Vítor Reis"]);
    await page.getByLabel("Buscar paciente pelo nome").fill("vitor");
    await expect(page.getByRole("option")).toHaveCount(1);
    await page.keyboard.press("Enter");
    await expect(sheet.locator("#patientId")).toHaveText("Vítor Reis");
});

test.describe("no celular", () => {
    test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

    test("os botões principais cabem na tela", async ({ page, psychologist }) => {
        await trpc(page, "patient.create", { nome: "Nina Celular", email: "nina@paciente.dev" });
        for (const [url, name] of [
            ["/agendamento", "Novo Agendamento"],
            ["/financeiro", "Lançar receita ou despesa"],
            ["/pacientes", "Novo Paciente"],
            ["/pacientes", "Mais opções de Nina Celular"],
        ]) {
            await page.goto(url);
            await expect(page.getByRole("button", { name })).toBeInViewport({ ratio: 1 });
        }
        await page.getByRole("link", { name: "Nina Celular" }).click();
        await expect(page.getByRole("button", { name: "Novo Registro" })).toBeInViewport({ ratio: 1 });
    });
});

test("feedback: envia a mensagem com a captura e avisa ao passar do limite do dia", async ({ page, psychologist }) => {
    await page.goto("/pacientes");
    await page.getByRole("button", { name: "Enviar feedback" }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByRole("button", { name: "Sugestão" }).click();
    await dialog.getByPlaceholder(/Descreva o que aconteceu/).fill("Gostaria de filtrar por clínica");
    const screenshot = await page.screenshot();
    await dialog.locator("input[type=file]").setInputFiles({ name: "tela.png", mimeType: "image/png", buffer: screenshot });
    await expect(dialog.getByAltText("Captura de tela anexada")).toBeVisible();
    const request = page.waitForRequest((r) => r.url().includes("feedback.submit"));
    await dialog.getByRole("button", { name: "Enviar feedback" }).click();
    expect((await request).postData()).toContain("data:image/jpeg;base64,");
    await expect(page.getByText("Obrigado pelo feedback!")).toBeVisible();
    await expect(dialog).toHaveCount(0);

    for (let i = 0; i < 9; i++) {
        await trpc(page, "feedback.submit", { message: "Mais um", page: "/pacientes", category: "outro" });
    }
    await page.getByRole("button", { name: "Enviar feedback" }).click();
    await dialog.getByRole("button", { name: "Sugestão" }).click();
    await dialog.getByPlaceholder(/Descreva o que aconteceu/).fill("Passou do limite");
    await dialog.getByRole("button", { name: "Enviar feedback" }).click();
    await expect(page.getByText("Você já enviou muitos feedbacks hoje. Tente novamente amanhã.")).toBeVisible();
});
