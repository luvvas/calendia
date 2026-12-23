import { expect, test } from "./fixtures";

test("troca de idioma vale para o site e o login, e a entrada do paciente segue em português", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("combobox", { name: "Idioma: Português" }).click();
    await page.getByRole("option", { name: "English" }).click();
    await expect(page.getByRole("link", { name: "I have an invitation" })).toBeVisible();

    await page.goto("/login");
    await expect(page.getByRole("heading", { name: "Welcome back" })).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("lang", "en");

    await page.goto("/consulta/entrar/link-invalido");
    await expect(page.locator("html")).toHaveAttribute("lang", "pt-BR");

    await page.goto("/login");
    await page.getByRole("combobox", { name: "Language: English" }).click();
    await page.getByRole("option", { name: "Español" }).click();
    await expect(page.getByRole("button", { name: "Iniciar sesión" })).toBeVisible();
});
