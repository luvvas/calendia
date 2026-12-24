import type { Browser, Page, WebSocketRoute } from "@playwright/test";
import { expect, test, trpc } from "./fixtures";

async function boardPixelIsInk(target: Page, x: number, y: number) {
    return target.getByRole("img", { name: "Quadro" }).evaluate(
        (canvas, [px, py]) => {
            const el = canvas as HTMLCanvasElement;
            const ctx = el.getContext("2d");
            if (!ctx) return false;
            const [r, g, b] = ctx.getImageData(Math.floor(px * el.width), Math.floor(py * el.height), 1, 1).data;
            return r < 128 && g < 128 && b < 128;
        },
        [x, y] as const
    );
}

function hhmm(date: Date) {
    return `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
}

function skipNearMidnight() {
    const hour = new Date().getHours();
    test.skip(hour === 0 || hour === 23, "janela perto da meia-noite");
}

async function openCall(page: Page, browser: Browser, nome: string, beforeJoin?: (patient: Page) => Promise<void>) {
    const now = new Date();
    const { id: patientId } = await trpc<{ id: string }>(page, "patient.create", { nome });
    const day = new Date(now);
    day.setHours(0, 0, 0, 0);
    await trpc(page, "appointment.create", {
        patientId,
        date: day.toISOString(),
        startTime: hhmm(new Date(now.getTime() - 5 * 60_000)),
        endTime: hhmm(new Date(now.getTime() + 45 * 60_000)),
        status: "confirmed",
        sessionType: "online",
        type: "individual",
        isRecurring: false,
    });

    await page.goto("/agendamento");
    await page.locator("#tab-day-view").click();
    await page.getByText(nome).first().click();
    await page.getByRole("dialog").getByRole("button", { name: /videochamada/i }).click();

    await expect(page).toHaveURL(/\/consulta\/[^/]+$/);
    await expect(page.getByText("Aguardando conexão...")).toBeVisible();
    await page.getByRole("button", { name: "Copiar link do paciente" }).click();
    const joinUrl = await page.evaluate(() => navigator.clipboard.readText());
    expect(joinUrl).toContain("/consulta/entrar/");

    const patientContext = await browser.newContext({
        permissions: ["camera", "microphone"],
        viewport: { width: 390, height: 844 },
        hasTouch: true,
        extraHTTPHeaders: { "cf-connecting-ip": "10.250.0.1" },
    });
    const patient = await patientContext.newPage();
    await beforeJoin?.(patient);
    await patient.goto(joinUrl);
    await expect(patient.getByText("Consulta online")).toBeVisible();
    await expect(patient.getByText("Ana")).toBeVisible();
    await patient.getByRole("button", { name: "Entrar na consulta" }).click();

    await expect(page.getByText("Aguardando conexão...")).toBeHidden({ timeout: 20_000 });
    await expect(patient.getByText(/Aguardando conexão|Conectando/)).toBeHidden({ timeout: 20_000 });

    return { patient, patientContext, joinUrl };
}

test("teleconsulta: psicóloga inicia, paciente entra pelo link público, conversam pelo chat, veem o quadro e a sessão é encerrada", async ({ page, browser, psychologist }) => {
    skipNearMidnight();
    const { patient, patientContext, joinUrl } = await openCall(page, browser, "Paula Online");

    const selfView = page.getByRole("button", { name: /^Sua câmera/ });
    await expect(selfView).toHaveAttribute("data-corner", "bottom-right");
    const box = await selfView.boundingBox();
    if (!box) throw new Error("miniatura sem posição");
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(120, 140, { steps: 8 });
    await page.mouse.up();
    await expect(selfView).toHaveAttribute("data-corner", "top-left");
    expect(await page.evaluate(() => localStorage.getItem("calendia:consulta:self-view"))).toContain("top-left");

    const before = await selfView.boundingBox();
    if (!before) throw new Error("miniatura sem posição");
    await selfView.hover();
    await page.mouse.move(before.x + before.width - 8, before.y + before.height - 8);
    await page.mouse.down();
    await page.mouse.move(before.x + before.width + 92, before.y + before.height - 8, { steps: 6 });
    await page.mouse.up();
    await expect.poll(async () => (await selfView.boundingBox())?.width ?? 0).toBeGreaterThan(before.width + 80);
    await expect(selfView).toHaveAttribute("data-corner", "top-left");

    await page.getByRole("button", { name: "Layout" }).click();
    await page.getByRole("menuitem", { name: "Lado a lado" }).click();
    await expect(selfView).toHaveCount(0);
    await expect(page.locator("video")).toHaveCount(2);
    await page.getByRole("button", { name: "Layout" }).click();
    await page.getByRole("menuitem", { name: "Destaque" }).click();
    await expect(selfView).toBeVisible();

    await expect(patient.getByRole("button", { name: "Compartilhar a tela" })).toHaveCount(0);
    await expect(page.getByRole("img", { name: "O paciente vê esta área" })).toBeVisible();
    await patient.getByRole("button", { name: "Ver imagem inteira" }).click();
    await expect(patient.locator("video").first()).toHaveClass(/object-contain/);
    await expect(page.getByRole("img", { name: "O paciente vê esta área" })).toBeHidden();
    await patient.getByRole("button", { name: "Preencher a tela" }).click();
    await expect(page.getByRole("img", { name: "O paciente vê esta área" })).toBeVisible();

    await page.getByRole("button", { name: "Compartilhar a tela" }).click();
    await expect(page.getByRole("heading", { name: "O que você quer mostrar?" })).toBeVisible();
    await expect(page.getByText("A aba do navegador não pode ser compartilhada.", { exact: false })).toBeVisible();
    await page.getByRole("button", { name: /^Uma janela/ }).click();
    const sharing = page.getByRole("region", { name: "Compartilhamento de tela" });
    await expect(sharing).toBeVisible();
    await expect(sharing.getByLabel("Prévia do que o paciente vê")).toBeVisible();
    await expect(page.getByRole("img", { name: "O paciente vê esta área" })).toBeHidden();
    await expect(patient.locator("video").first()).toHaveClass(/object-contain/);
    await sharing.getByRole("button", { name: "Parar" }).click();
    await expect(sharing).toBeHidden();
    await expect(patient.locator("video").first()).toHaveClass(/object-cover/);

    await page.getByRole("button", { name: "Chat", exact: true }).click();
    await expect(page.getByText("As mensagens não são salvas e somem quando a chamada termina.")).toBeVisible();
    await page.getByLabel("Mensagem", { exact: true }).fill("Oi, Paula! Material em https://cvv.org.br");
    await page.getByRole("button", { name: "Enviar mensagem" }).click();

    await expect(patient.getByRole("button", { name: "Chat, 1 nova(s)" })).toBeVisible();
    await patient.getByRole("button", { name: /^Chat/ }).click();
    await expect(patient.getByRole("link", { name: "https://cvv.org.br" })).toHaveAttribute("href", "https://cvv.org.br");
    await patient.getByLabel("Mensagem", { exact: true }).fill("Recebi, obrigada!");
    await patient.getByLabel("Mensagem", { exact: true }).press("Enter");
    await expect(page.getByText("Recebi, obrigada!")).toBeVisible();
    await patient.getByRole("button", { name: "Fechar chat" }).click();
    await page.getByRole("button", { name: "Fechar chat" }).click();

    await expect(patient.getByRole("button", { name: "Abrir quadro" })).toHaveCount(0);
    await page.getByRole("button", { name: "Abrir quadro" }).click();
    const canvas = page.getByRole("img", { name: "Quadro" });
    const area = await canvas.boundingBox();
    if (!area) throw new Error("quadro sem posição");
    await page.mouse.move(area.x + area.width * 0.2, area.y + area.height * 0.5);
    await page.mouse.down();
    await page.mouse.move(area.x + area.width * 0.8, area.y + area.height * 0.5, { steps: 12 });
    await page.mouse.up();

    await expect(patient.getByRole("img", { name: "Quadro" })).toBeVisible();
    await expect.poll(() => boardPixelIsInk(patient, 0.5, 0.5), { timeout: 2_000 }).toBe(true);
    expect(await boardPixelIsInk(patient, 0.5, 0.2)).toBe(false);
    await expect(patient.getByRole("button", { name: "Limpar" })).toHaveCount(0);

    await page.getByRole("button", { name: "Limpar" }).click();
    await expect.poll(() => boardPixelIsInk(patient, 0.5, 0.5)).toBe(false);
    await page.getByRole("button", { name: "Fechar quadro" }).first().click();
    await expect(patient.getByRole("img", { name: "Quadro" })).toBeHidden();

    await patient.getByRole("button", { name: "Encerrar" }).click();
    await patient.getByRole("button", { name: "Entrar na consulta" }).click();
    await expect(patient.getByText(/Aguardando conexão|Conectando/)).toBeHidden({ timeout: 20_000 });
    await page.getByRole("button", { name: "Chat", exact: true }).click();
    await expect(page.getByText("Recebi, obrigada!")).toBeVisible();
    await page.getByLabel("Mensagem", { exact: true }).fill("Voltou?");
    await page.getByLabel("Mensagem", { exact: true }).press("Enter");
    await expect(patient.getByRole("button", { name: "Chat, 1 nova(s)" })).toBeVisible();

    await page.getByRole("button", { name: "Encerrar" }).click();
    await expect(page).toHaveURL(/\/agendamento$/);
    await expect(patient.getByText("Chamada encerrada")).toBeVisible({ timeout: 3_000 });

    await patient.goto(joinUrl);
    await expect(patient.getByText("Link inválido")).toBeVisible();
    await patientContext.close();
});

test("teleconsulta: a queda da sinalização no meio da chamada não encerra a chamada nem o chat", async ({ page, browser, psychologist }) => {
    skipNearMidnight();
    let resolvePeerLeft: () => void = () => {};
    const peerLeft = new Promise<void>((resolve) => {
        resolvePeerLeft = resolve;
    });
    await page.routeWebSocket(/\/ws\/signaling\//, (ws) => {
        const server = ws.connectToServer();
        server.onMessage((message) => {
            ws.send(message);
            if (String(message).includes("peer_left")) resolvePeerLeft();
        });
    });

    let signaling: WebSocketRoute | undefined;
    const { patient, patientContext, joinUrl } = await openCall(page, browser, "Paulo Sinal", async (target) => {
        await target.routeWebSocket(/\/ws\/signaling\//, (ws) => {
            ws.connectToServer();
            signaling = ws;
        });
    });

    expect(signaling).toBeDefined();
    await signaling?.close();
    await peerLeft;
    await expect(patient.getByText("Chamada encerrada")).toBeHidden();
    await expect(page.getByText("Chamada encerrada")).toBeHidden();
    await expect(page.getByText("Aguardando conexão...")).toBeHidden();

    await page.getByRole("button", { name: "Chat", exact: true }).click();
    await page.getByLabel("Mensagem", { exact: true }).fill("Ainda aqui?");
    await page.getByLabel("Mensagem", { exact: true }).press("Enter");
    await expect(patient.getByRole("button", { name: "Chat, 1 nova(s)" })).toBeVisible();

    await patient.goto(joinUrl);
    await expect(page.getByText("Aguardando conexão...")).toBeVisible();
    await patient.getByRole("button", { name: "Entrar na consulta" }).click();
    await expect(page.getByText("Aguardando conexão...")).toBeHidden({ timeout: 20_000 });
    await expect(patient.getByText(/Aguardando conexão|Conectando/)).toBeHidden({ timeout: 20_000 });
    await expect(page.getByText("Ainda aqui?")).toBeVisible();
    await page.getByLabel("Mensagem", { exact: true }).fill("Voltou!");
    await page.getByLabel("Mensagem", { exact: true }).press("Enter");
    await expect(patient.getByRole("button", { name: "Chat, 1 nova(s)" })).toBeVisible();

    await patient.getByRole("button", { name: "Encerrar" }).click();
    await expect(page.getByText("Aguardando conexão...")).toBeVisible();
    await expect(page.getByText("Chamada encerrada")).toBeHidden();
    await patientContext.close();
});

test("depois de encerrar, reiniciar a chamada não religa a câmera do paciente sozinha", async ({ page, browser, psychologist }) => {
    skipNearMidnight();
    const { patient, patientContext, joinUrl } = await openCall(page, browser, "Rita Reinício");

    await page.getByRole("button", { name: "Encerrar" }).click();
    await expect(page).toHaveURL(/\/agendamento$/);
    await expect(patient.getByText("Chamada encerrada")).toBeVisible();

    await page.locator("#tab-day-view").click();
    await page.getByText("Rita Reinício").first().click();
    await page.getByRole("dialog").getByRole("button", { name: /videochamada/i }).click();
    await expect(page.getByText("Aguardando conexão...")).toBeVisible();
    await page.waitForTimeout(1500);
    await expect(page.getByText("Aguardando conexão...")).toBeVisible();
    await expect(patient.getByText("Chamada encerrada")).toBeVisible();

    await patient.goto(joinUrl);
    await patient.getByRole("button", { name: "Entrar na consulta" }).click();
    await expect(page.getByText("Aguardando conexão...")).toBeHidden({ timeout: 20_000 });
    await patientContext.close();
});
