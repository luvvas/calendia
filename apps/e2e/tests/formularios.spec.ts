import { expect, setFlagFor, test, trpc, uniqueIp } from "./fixtures";

test("formulários: desligado, o menu e a tela não aparecem", async ({ page, psychologist }) => {
    await page.goto("/formularios");
    await expect(page.getByRole("link", { name: "Documentos" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Formulários" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Novo Formulário" })).toHaveCount(0);
});

test("formulários: cria, envia o link, paciente responde sem login e a psicóloga lê", async ({ page, psychologist, browser }) => {
    await setFlagFor(page, "formularios", true);
    const { id } = await trpc<{ id: string }>(page, "patient.create", { nome: "Davi Fictício" });

    await page.goto("/inicio");
    await page.getByRole("link", { name: "Formulários" }).click();
    await expect(page.getByText("Nenhum formulário encontrado")).toBeVisible();
    await expect(page.getByText("Experimental", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Novo Formulário" }).click();
    const sheet = page.getByRole("dialog");
    await sheet.getByRole("button", { name: "Salvar" }).click();
    await expect(sheet.getByText("Informe o título")).toBeVisible();
    await expect(sheet.getByText("Escreva a pergunta")).toBeVisible();

    await sheet.getByLabel("Título").fill("Diário da semana");
    const question = (n: number) => sheet.getByRole("group", { name: `Pergunta ${n}`, exact: true });
    const fill = async (n: number, label: string, type?: string) => {
        if (n > 1) await sheet.getByRole("button", { name: "Adicionar pergunta" }).click();
        await question(n).getByLabel("Texto da pergunta").fill(label);
        if (!type) return;
        await question(n).getByLabel("Tipo de resposta").click();
        await page.getByRole("option", { name: type }).click();
    };
    await fill(1, "Como foi a semana?");
    await fill(2, "Quanta ansiedade sentiu?", "Escala de 0 a 10");
    await fill(3, "Dormiu bem?", "Sim ou não");
    await question(3).getByRole("switch", { name: "Obrigatória" }).click();
    await fill(4, "Como está o humor?", "Escolha única");
    await sheet.getByRole("button", { name: "Salvar" }).click();
    await expect(sheet.getByText(/Informe de 2 a 20 opções/)).toBeVisible();
    await question(4).getByLabel(/Opções/).fill("Bom\nRuim");
    await sheet.getByRole("button", { name: "Subir pergunta 4" }).click();
    await sheet.getByRole("button", { name: "Salvar" }).click();
    await expect(page.getByText("Formulário criado com sucesso!")).toBeVisible();

    const row = page.getByRole("row", { name: /Diário da semana/ });
    await row.getByTitle("Duplicar").click();
    const copy = page.getByRole("row", { name: /Diário da semana \(cópia\)/ });
    await copy.getByTitle("Arquivar").click();
    await expect(copy).toHaveCount(0);
    await page.getByRole("tab", { name: "Arquivados" }).click();
    await expect(copy).toBeVisible();

    await page.goto(`/pacientes/${id}`);
    await page.getByRole("tab", { name: "Formulários" }).click();
    await expect(page.getByText("Nenhum formulário enviado")).toBeVisible();
    await page.getByRole("button", { name: "Enviar formulário" }).click();
    await sheet.getByLabel("Formulário").click();
    await expect(page.getByRole("option")).toHaveCount(1);
    await page.getByRole("option", { name: "Diário da semana" }).click();
    await sheet.getByRole("button", { name: "Gerar link" }).click();
    const link = sheet.getByLabel("Link do paciente");
    const firstUrl = await link.inputValue();
    expect(firstUrl).toContain("/formulario/");
    await sheet.getByRole("button", { name: "Fechar" }).last().click();

    const sent = page.getByRole("row", { name: /Diário da semana/ });
    await expect(sent.getByText(/Aguardando até/)).toBeVisible();
    await sent.getByTitle("Gerar novo link").click();
    await expect(link).not.toHaveValue(firstUrl);
    const url = await link.inputValue();
    await sheet.getByRole("button", { name: "Fechar" }).last().click();

    const context = await browser.newContext({
        viewport: { width: 390, height: 800 },
        extraHTTPHeaders: { "cf-connecting-ip": uniqueIp() },
    });
    const patient = await context.newPage();
    await patient.goto(firstUrl);
    await expect(patient.getByText("Link inválido ou não encontrado.")).toBeVisible();

    await patient.goto(url);
    await expect(patient.getByRole("heading", { name: "Diário da semana" })).toBeVisible();
    await expect(patient.getByText("Ana Teste Silva")).toBeVisible();
    await expect(patient.getByText("Davi")).toHaveCount(0);
    expect(await patient.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await patient.getByRole("button", { name: "Enviar respostas" }).click();
    await expect(patient.getByText("Responda esta pergunta para enviar.")).toHaveCount(3);
    await patient.getByRole("textbox", { name: "Como foi a semana?" }).fill("Semana difícil");
    await patient.getByText("0", { exact: true }).click();
    await patient.getByText("Ruim", { exact: true }).click();
    await patient.getByRole("button", { name: "Enviar respostas" }).click();
    await expect(patient.getByRole("heading", { name: "Respostas enviadas" })).toBeVisible();
    await patient.reload();
    await expect(patient.getByText("Este formulário já foi respondido.")).toBeVisible();
    await context.close();

    await page.reload();
    await page.getByRole("tab", { name: "Formulários" }).click();
    await expect(sent.getByText(/Respondido em/)).toBeVisible();
    await sent.getByTitle("Ver respostas").click();
    await expect(sheet.getByText("Semana difícil")).toBeVisible();
    await expect(sheet.getByText("0 de 10")).toBeVisible();
    await expect(sheet.getByText("Ruim")).toBeVisible();
    await expect(sheet.getByText("Sem resposta")).toBeVisible();
});

test("formulários: fechar ou trocar de aba com o servidor lento não perde o link", async ({ page, psychologist }) => {
    await setFlagFor(page, "formularios", true);
    const { id } = await trpc<{ id: string }>(page, "patient.create", { nome: "Lia Fictícia" });
    await trpc(page, "form.create", { title: "Check-in", questions: [{ id: "q", type: "texto", label: "Tudo bem?", required: true }] });
    await page.route(/formRequest\.(create|renewLink)/, async (route) => {
        await new Promise((resolve) => setTimeout(resolve, 1000));
        await route.continue();
    });

    await page.goto(`/pacientes/${id}?aba=formularios`);
    await page.getByRole("button", { name: "Enviar formulário" }).click();
    const sheet = page.getByRole("dialog");
    await sheet.getByLabel("Formulário").click();
    await page.getByRole("option", { name: "Check-in" }).click();
    await sheet.getByRole("button", { name: "Gerar link" }).click();
    await page.keyboard.press("Escape");
    const link = sheet.getByLabel("Link do paciente");
    await expect(link).toHaveValue(/\/formulario\//);
    await expect(sheet.getByText("Check-in")).toBeVisible();
    const firstUrl = await link.inputValue();
    await page.keyboard.press("Escape");
    await expect(sheet).toHaveCount(0);

    const renewed = page.waitForResponse(/formRequest\.renewLink/);
    await page.getByTitle("Gerar novo link").click();
    await page.getByRole("tab", { name: "Prontuário" }).click();
    await renewed;
    await page.getByRole("tab", { name: "Formulários" }).click();
    await expect(link).toHaveValue(/\/formulario\//);
    expect(await link.inputValue()).not.toBe(firstUrl);
});
