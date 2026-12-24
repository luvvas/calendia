import { expect, test, trpc } from "./fixtures";

test("primeiros passos: abre o perfil na aba certa, marca o que foi feito e pode ser ocultado", async ({ page, psychologist }) => {
    await page.goto("/inicio");
    const steps = page.getByRole("region", { name: "Primeiros passos" });
    await expect(steps.getByText("0 de 5 prontos")).toBeVisible();

    await steps.getByRole("button", { name: /chave Pix/ }).click();
    const profile = page.getByRole("dialog", { name: "Meu Perfil" });
    await profile.getByLabel("Chave Pix").fill("ana@teste.dev");
    await profile.getByRole("button", { name: "Salvar" }).click();
    await expect(profile).toBeHidden();
    await expect(steps.getByText("1 de 5 prontos")).toBeVisible();

    await steps.getByRole("button", { name: /horários de atendimento/ }).click();
    await expect(profile.getByRole("tab", { name: "Expediente" })).toHaveAttribute("aria-selected", "true");
    await profile.getByRole("button", { name: "Cancelar" }).click();
    await expect(profile).toBeHidden();

    await trpc(page, "patient.create", { nome: "Primeira Paciente" });
    await page.reload();
    await expect(steps.getByText("2 de 5 prontos")).toBeVisible();

    await steps.getByRole("button", { name: "Ocultar" }).click();
    await expect(steps).toHaveCount(0);
    await page.reload();
    await expect(page.getByText("Próximas sessões")).toBeVisible();
    await expect(steps).toHaveCount(0);
});

test("agendamento curto e link da videochamada antes da sessão", async ({ page, context, browser, psychologist }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    const { id: patientId } = await trpc<{ id: string }>(page, "patient.create", { nome: "Paula Online", telefone: "11999990000" });
    await page.goto("/agendamento");
    await page.locator("#btn-new-appointment").click();
    let sheet = page.getByRole("dialog");
    await expect(sheet.getByLabel("Online ou presencial?")).toBeVisible();
    await expect(sheet.getByLabel("Observações")).toBeHidden();
    await sheet.getByRole("button", { name: /^Mais opções/ }).click();
    await sheet.getByLabel("Observações").fill("Primeira conversa");
    await sheet.getByRole("button", { name: /^Mais opções/ }).click();
    await expect(sheet.getByRole("button", { name: /Observações/ })).toBeVisible();
    await sheet.getByRole("button", { name: /^Mais opções/ }).click();
    await sheet.getByLabel("Link da videochamada (opcional)").fill("meet.google.com/abc");
    await sheet.getByRole("button", { name: /^Mais opções/ }).click();
    await sheet.getByRole("combobox", { name: "Paciente" }).click();
    await page.getByRole("option", { name: "Paula Online" }).click();
    await sheet.getByRole("button", { name: "Salvar" }).click();
    await expect(sheet.getByLabel("Link da videochamada (opcional)")).toBeVisible();
    await sheet.getByRole("button", { name: "Cancelar" }).click();

    const date = new Date();
    date.setHours(0, 0, 0, 0);
    date.setDate(date.getDate() + 1);
    await trpc(page, "appointment.create", {
        patientId,
        date: date.toISOString(),
        startTime: "14:00",
        endTime: "14:50",
        status: "confirmed",
        sessionType: "online",
        type: "individual",
        isRecurring: false,
    });
    await page.reload();
    await page.locator("#tab-day-view").click();
    await page.locator("#btn-next").click();
    await page.getByText("14:00 — 14:50").click();
    sheet = page.getByRole("dialog");
    await sheet.getByRole("button", { name: "Ver o link" }).click();
    await sheet.getByRole("button", { name: "Copiar link" }).click();
    await expect(page.getByText("Link copiado!")).toBeVisible();
    const url = await page.evaluate(() => navigator.clipboard.readText());
    await expect(sheet.getByRole("link", { name: "Enviar pelo WhatsApp" })).toHaveAttribute(
        "href",
        new RegExp(`^https://wa.me/5511999990000.*${encodeURIComponent(url).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`)
    );

    const visitor = await browser.newContext({ extraHTTPHeaders: { "cf-connecting-ip": "10.250.0.2" } });
    const patient = await visitor.newPage();
    await patient.goto(url);
    await expect(patient.getByRole("button", { name: "Entrar na consulta" })).toBeVisible();
    await visitor.close();
});
