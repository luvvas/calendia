import { readFileSync } from "fs";
import { strFromU8, unzipSync } from "fflate";
import { PASSWORD, expect, test, trpc } from "./fixtures";

test("perfil: exportar dados e excluir a conta", async ({ page, psychologist }) => {
    await trpc(page, "patient.create", { nome: "Paciente Exportado" });
    await page.goto("/inicio");

    await page.getByRole("button", { name: new RegExp(psychologist.name) }).click();
    await page.getByRole("dialog", { name: "Meu Perfil" }).getByRole("tab", { name: "Segurança" }).click();
    const download = page.waitForEvent("download");
    await page.getByRole("button", { name: "Exportar meus dados" }).click();
    const file = await download;
    expect(file.suggestedFilename()).toMatch(/^calendia-export-\d{4}-\d{2}-\d{2}\.zip$/);
    const zip = unzipSync(new Uint8Array(readFileSync((await file.path())!)));
    expect(Object.keys(zip)).toEqual(expect.arrayContaining(["dados.json", "LEIA-ME.txt"]));
    const exported = JSON.parse(strFromU8(zip["dados.json"]));
    expect(exported.psychologist.email).toBe(psychologist.email);
    expect(exported.patients.map((p: { nome: string }) => p.nome)).toEqual(["Paciente Exportado"]);
    await expect(page.getByText("Dados exportados com sucesso!")).toBeVisible();

    await page.getByRole("button", { name: "Excluir minha conta" }).click();
    await expect(page.getByRole("dialog", { name: "Excluir conta permanentemente?" })).toBeVisible();
    await page.getByRole("button", { name: "Excluir permanentemente" }).click();
    await expect(page).not.toHaveURL(/\/inicio/);

    await page.goto("/login");
    await page.getByLabel("Email").fill(psychologist.email);
    await page.getByLabel("Senha").fill(PASSWORD);
    await page.getByRole("button", { name: "Entrar" }).click();
    await expect(page).toHaveURL(/\/login/);
});

test("perfil: alterar senha confere a atual e vale no próximo login", async ({ page, psychologist }) => {
    const novaSenha = "Nova@Senha456";
    await page.goto("/inicio");

    await page.getByRole("button", { name: new RegExp(psychologist.name) }).click();
    const perfil = page.getByRole("dialog", { name: "Meu Perfil" });
    await perfil.getByRole("tab", { name: "Segurança" }).click();
    await perfil.getByRole("button", { name: "Alterar senha" }).click();

    const dialog = page.getByRole("dialog", { name: "Alterar senha" });
    await dialog.getByLabel("Senha atual").fill("senha-errada-1");
    await dialog.getByLabel("Nova senha", { exact: true }).fill(novaSenha);
    await dialog.getByLabel("Confirmar nova senha").fill(novaSenha);
    await dialog.getByRole("button", { name: "Alterar senha" }).click();
    await expect(dialog.getByRole("alert")).toHaveText("A senha atual está incorreta.");

    await dialog.getByLabel("Senha atual").fill(PASSWORD);
    await dialog.getByRole("button", { name: "Alterar senha" }).click();
    await expect(page.getByText("Senha alterada. Os outros dispositivos foram desconectados.")).toBeVisible();
    await expect(dialog).toBeHidden();
    await expect(perfil).toBeVisible();
    await expect(page.getByText("Perfil atualizado")).toHaveCount(0);

    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: "Sair" }).click();
    await expect(page).toHaveURL(/\/login/);
    await page.getByLabel("Email").fill(psychologist.email);
    await page.getByLabel("Senha").fill(novaSenha);
    await page.getByRole("button", { name: "Entrar" }).click();
    await expect(page).toHaveURL(/\/inicio/);
});

test("perfil: trocar e-mail pede a senha e espera a confirmação no endereço novo", async ({ page, psychologist }) => {
    const novo = `novo-${Date.now()}@teste.calendia.app.br`;
    await page.goto("/inicio");

    await page.getByRole("button", { name: new RegExp(psychologist.name) }).click();
    const perfil = page.getByRole("dialog", { name: "Meu Perfil" });
    await expect(perfil.getByLabel("E-mail de acesso")).toHaveValue(psychologist.email);
    await perfil.getByRole("button", { name: "Alterar", exact: true }).click();

    const dialog = page.getByRole("dialog", { name: "Alterar e-mail" });
    await dialog.getByLabel("Novo e-mail").fill(novo);
    await dialog.getByLabel("Senha atual").fill("senha-errada-1");
    await dialog.getByRole("button", { name: "Enviar link" }).click();
    await expect(dialog.getByRole("alert")).toHaveText("A senha atual está incorreta.");

    await dialog.getByLabel("Senha atual").fill(PASSWORD);
    await dialog.getByRole("button", { name: "Enviar link" }).click();
    const enviado = page.getByRole("dialog", { name: "Confirme no novo e-mail" });
    await expect(enviado).toContainText(novo);
    await enviado.getByRole("button", { name: "Entendi" }).click();
    await expect(perfil).toBeVisible();
    await expect(page.getByText("Perfil atualizado")).toHaveCount(0);
    await expect(perfil.getByLabel("E-mail de acesso")).toHaveValue(psychologist.email);
});

test("link de troca de e-mail vencido mostra o motivo", async ({ page }) => {
    await page.goto("/email-alterado?error=TOKEN_EXPIRED");
    await expect(page.getByText("Não foi possível trocar o e-mail")).toBeVisible();
    await expect(page.getByText("O link expirou.", { exact: false })).toBeVisible();
    await expect(page.getByRole("link", { name: "Ir para o login" })).toBeVisible();
});

test("sair encerra a sessão e protege as rotas", async ({ page, psychologist }) => {
    await page.goto("/inicio");
    await page.getByRole("button", { name: "Sair" }).click();
    await expect(page).toHaveURL(/\/login/);
    await page.goto("/financeiro");
    await expect(page).toHaveURL(/\/login/);
});

test("sessão expirada no servidor leva para o login na próxima consulta", async ({ page, psychologist }) => {
    await page.goto("/pacientes");
    await expect(page.locator("#btn-new-patient")).toBeVisible();

    await page.context().clearCookies();
    await page.getByRole("link", { name: "Financeiro" }).click();
    await expect(page).toHaveURL(/\/login/);
});

test("perfil: escolher um tema pronto, desligar ilustrações e voltar ao padrão", async ({ page, psychologist }) => {
    const primary = () => page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--primary").trim());
    const openTheme = async () => {
        await page.getByRole("button", { name: new RegExp(psychologist.name) }).click();
        const dialog = page.getByRole("dialog", { name: "Meu Perfil" });
        await dialog.getByRole("tab", { name: "Customização" }).click();
        return dialog;
    };
    await page.goto("/inicio");
    const original = await primary();
    const illustration = page.getByRole("region", { name: "Boas-vindas" }).locator("[data-slot=illustration]");
    await expect(page.getByText("Você não tem sessões hoje.")).toBeVisible();
    await expect(illustration).toBeVisible();

    let perfil = await openTheme();
    await expect(perfil.getByRole("radio", { name: /Calendia/ })).toBeChecked();
    await perfil.getByText("Lavanda").click();
    await expect.poll(primary).toBe("#7a6188");
    await page.keyboard.press("Escape");
    await expect.poll(primary).toBe(original);

    perfil = await openTheme();
    await perfil.getByText("Sálvia").click();
    await perfil.getByRole("switch", { name: "Mostrar ilustrações" }).click();
    await perfil.getByRole("button", { name: "Salvar" }).click();
    await expect(page.getByText("Perfil atualizado com sucesso!")).toBeVisible();
    await page.reload();
    await expect.poll(primary).toBe("#5f7350");
    await expect(page.locator("html")).toHaveAttribute("data-no-illustrations", "");
    await expect(page.getByText("Você não tem sessões hoje.")).toBeVisible();
    await expect(page.locator("[data-slot=illustration]:visible")).toHaveCount(0);

    perfil = await openTheme();
    await expect(perfil.getByRole("radio", { name: /Sálvia/ })).toBeChecked();
    await expect(perfil.getByRole("switch", { name: "Mostrar ilustrações" })).not.toBeChecked();
    await perfil.getByText("Personalizar cores").click();
    await perfil.getByRole("textbox").last().fill("#123456");
    await expect(perfil.getByText("Você está usando cores personalizadas.", { exact: false })).toBeVisible();
    await perfil.getByRole("radio", { name: /Calendia/ }).check({ force: true });
    await perfil.getByRole("switch", { name: "Mostrar ilustrações" }).click();
    await perfil.getByRole("button", { name: "Salvar" }).click();
    await expect(perfil).toBeHidden();
    await page.reload();
    await expect(page.getByRole("button", { name: new RegExp(psychologist.name) })).toBeVisible();
    await expect.poll(primary).toBe(original);
    await expect(page.locator("html")).not.toHaveAttribute("data-no-illustrations", "");
    await expect(illustration).toBeVisible();
});

test("início: não afirma que o dia está livre quando a agenda não carrega", async ({ page, psychologist }) => {
    await page.route(/\/trpc\/[^?]*home\.summary/, (route) => route.abort());
    await page.goto("/inicio");
    await expect(page.getByText("Não foi possível carregar os dados.")).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText("Nenhuma sessão marcada")).toHaveCount(0);
    await expect(page.getByRole("region", { name: "Boas-vindas" })).toContainText(psychologist.name.split(" ")[0]);
    await expect(page.getByText("Você não tem sessões hoje.")).toHaveCount(0);
});
