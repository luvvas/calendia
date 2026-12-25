import { type Page } from "@playwright/test";
import { expect, test, trpc, trpcQuery } from "./fixtures";

async function fillAppointment(page: Page, patient: string, start: string, end: string) {
    const sheet = page.getByRole("dialog");
    await sheet.getByRole("combobox", { name: "Paciente" }).click();
    await page.getByRole("option", { name: patient }).click();
    await sheet.getByLabel("Início").fill(start);
    await sheet.getByLabel("Início").blur();
    await sheet.getByLabel("Fim").fill(end);
    await sheet.getByLabel("Fim").blur();
    return sheet;
}

test("agenda: criar, ver nas visões, conflito, reagendar e excluir", async ({ page, psychologist }) => {
    await trpc(page, "patient.create", { nome: "Diego Agenda" });

    await page.goto("/agendamento");
    await page.locator("#btn-new-appointment").click();
    let sheet = await fillAppointment(page, "Diego Agenda", "10:00", "10:50");
    await sheet.getByRole("button", { name: "Salvar" }).click();
    await expect(page.getByText("Agendamento criado com sucesso!")).toBeVisible();
    await expect(sheet).toBeHidden();

    await page.locator("#tab-day-view").click();
    await expect(page.getByText("Diego Agenda").first()).toBeVisible();
    await expect(page.getByText("10:00 — 10:50")).toBeVisible();
    await page.locator("#tab-week-view").click();
    await expect(page.getByText("Diego").first()).toBeVisible();
    await page.locator("#tab-month-view").click();
    await expect(page.getByText("Diego").first()).toBeVisible();

    await page.locator("#btn-new-appointment").click();
    sheet = await fillAppointment(page, "Diego Agenda", "10:30", "11:20");
    await expect(sheet.getByText("O horário das")).toBeVisible();
    await sheet.getByRole("button", { name: "Salvar" }).click();
    await expect(sheet.getByText("Confirme acima ou escolha outro horário para salvar.")).toBeVisible();
    await sheet.getByRole("switch", { name: "Agendar mesmo assim" }).click();
    await sheet.getByRole("button", { name: "Salvar" }).click();
    await expect(page.getByText("Agendamento criado com sucesso!").first()).toBeVisible();
    await expect(sheet).toBeHidden();

    await page.locator("#tab-day-view").click();
    await page.getByText("10:30 — 11:20").click();
    sheet = page.getByRole("dialog");
    await sheet.getByLabel("Início").fill("15:00");
    await sheet.getByLabel("Início").blur();
    await sheet.getByLabel("Fim").fill("15:50");
    await sheet.getByLabel("Fim").blur();
    await sheet.getByRole("button", { name: "Salvar" }).click();
    await expect(page.getByText("Agendamento atualizado com sucesso!")).toBeVisible();
    await expect(page.getByText("15:00 — 15:50")).toBeVisible();

    await page.getByText("15:00 — 15:50").click();
    await page.getByRole("dialog").getByRole("button", { name: "Excluir" }).click();
    await expect(page.getByText("Agendamento excluído com sucesso!")).toBeVisible();
    await expect(page.getByText("15:00 — 15:50")).toHaveCount(0);
    await expect(page.getByText("10:00 — 10:50")).toBeVisible();
});

test("fim antes do início mostra erro no formulário", async ({ page, psychologist }) => {
    await trpc(page, "patient.create", { nome: "Elisa Erro" });
    await page.goto("/agendamento");
    await page.locator("#btn-new-appointment").click();
    const sheet = await fillAppointment(page, "Elisa Erro", "11:00", "10:00");
    await sheet.getByRole("button", { name: "Salvar" }).click();
    await expect(sheet.getByText("O fim deve ser depois do início")).toBeVisible();
});

test("lembrete por e-mail: padrão no perfil e campo no agendamento", async ({ page, psychologist }) => {
    await trpc(page, "patient.create", { nome: "Fábio Lembrete", email: "fabio@teste.dev" });
    await trpc(page, "patient.create", { nome: "Gina Sem Email" });

    await page.goto("/agendamento");
    await page.getByRole("button", { name: new RegExp(psychologist.name) }).click();
    const profile = page.getByRole("dialog", { name: "Meu Perfil" });
    await profile.getByRole("tab", { name: "Expediente" }).click();
    await profile.getByRole("switch", { name: "Lembrete por e-mail em novos agendamentos" }).click();
    await profile.getByRole("combobox", { name: "Enviar" }).click();
    await page.getByRole("option", { name: "2 horas antes", exact: true }).click();
    await profile.getByRole("button", { name: "Salvar" }).click();
    await expect(page.getByText("Perfil atualizado com sucesso!")).toBeVisible();
    await expect(profile).toBeHidden();

    await page.locator("#btn-new-appointment").click();
    let sheet = await fillAppointment(page, "Gina Sem Email", "09:00", "09:50");
    await expect(sheet.getByText("Este paciente não tem e-mail cadastrado.")).toBeVisible();
    await sheet.getByRole("button", { name: /^Mais opções/ }).click();
    await expect(sheet.getByRole("switch", { name: "Lembrete por e-mail" })).toBeChecked();
    await expect(sheet.getByRole("combobox", { name: "Enviar" })).toHaveText("2 horas antes");
    await expect(sheet.getByText("Este paciente não tem e-mail cadastrado.")).toBeVisible();
    await sheet.getByRole("button", { name: "Cancelar" }).click();

    await page.locator("#btn-new-appointment").click();
    sheet = await fillAppointment(page, "Fábio Lembrete", "14:00", "14:50");
    await expect(sheet.getByText("Este paciente não tem e-mail cadastrado.")).toHaveCount(0);
    await sheet.getByRole("button", { name: /^Mais opções/ }).click();
    await sheet.getByRole("combobox", { name: "Enviar" }).click();
    await page.getByRole("option", { name: "24 horas antes", exact: true }).click();
    await expect(sheet.getByText("O e-mail leva o link da videochamada.")).toBeVisible();
    await sheet.getByRole("button", { name: "Salvar" }).click();
    await expect(page.getByText("Agendamento criado com sucesso!")).toBeVisible();

    const [created] = await trpcQuery<{ reminderEnabled: boolean; reminderMinutesBefore: number | null }[]>(
        page,
        "appointment.list"
    );
    expect(created.reminderEnabled).toBe(true);
    expect(created.reminderMinutesBefore).toBe(1440);

    await page.locator("#tab-day-view").click();
    await page.getByText("14:00 — 14:50").click();
    sheet = page.getByRole("dialog");
    await sheet.getByRole("button", { name: /^Mais opções. *Lembrete por e-mail/ }).click();
    await expect(sheet.getByRole("switch", { name: "Lembrete por e-mail" })).toBeChecked();
    await sheet.getByRole("switch", { name: "Lembrete por e-mail" }).click();
    await sheet.getByRole("button", { name: "Salvar" }).click();
    await expect(page.getByText("Agendamento atualizado com sucesso!")).toBeVisible();

    const [updated] = await trpcQuery<{ reminderEnabled: boolean }[]>(page, "appointment.list");
    expect(updated.reminderEnabled).toBe(false);
});

type ListedAppointment = { id: string; date: string; startTime: string; seriesId: string | null };

function localKey(date: Date) {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function mondayOfThisWeek() {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
    return d;
}

function addDays(date: Date, days: number) {
    const d = new Date(date);
    d.setDate(d.getDate() + days);
    return d;
}

function inSp(date: string) {
    return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date(date));
}

test("série semanal: conflitos antes de criar e excluir esta e as próximas", async ({ page, psychologist }) => {
    const patient = await trpc<{ id: string }>(page, "patient.create", { nome: "Helena Série" });
    const start = addDays(mondayOfThisWeek(), 7);
    await trpc(page, "appointment.create", {
        patientId: patient.id,
        date: addDays(start, 14).toISOString(),
        startTime: "10:20",
        endTime: "11:10",
        status: "confirmed",
        sessionType: "online",
        type: "individual",
    });

    await page.goto("/agendamento");
    await page.locator("#btn-new-appointment").click();
    const sheet = await fillAppointment(page, "Helena Série", "10:00", "10:50");
    await sheet.locator("#date").fill(start.toLocaleDateString("pt-BR"));
    await sheet.locator("#date").blur();
    await sheet.getByRole("switch", { name: "Repetir toda semana" }).click();
    await sheet.getByLabel("Número de semanas").fill("4");
    await sheet.getByRole("button", { name: "Salvar" }).click();

    const conflicts = page.getByRole("dialog", { name: /1 das 4 datas bate/ });
    await expect(conflicts).toBeVisible();
    await conflicts.getByRole("button", { name: "Pular essas datas" }).click();
    await expect(page.getByText("3 sessões agendadas na série.")).toBeVisible();

    const series = (await trpcQuery<ListedAppointment[]>(page, "appointment.list"))
        .filter((a) => a.seriesId)
        .sort((a, b) => a.date.localeCompare(b.date));
    expect(series.map((a) => inSp(a.date))).toEqual([0, 7, 21].map((d) => localKey(addDays(start, d))));

    await page.locator("#tab-week-view").click();
    await page.locator("#btn-next").click();
    await page.locator("#btn-next").click();
    await page.locator(`[data-day="${localKey(addDays(start, 7))}"]`).getByText("Helena Série").click();
    await page.getByRole("dialog").getByRole("button", { name: "Excluir" }).click();
    await page.locator("#btn-scope-following").click();
    await expect(page.getByText("2 sessões excluídas.")).toBeVisible();

    const left = (await trpcQuery<ListedAppointment[]>(page, "appointment.list")).filter((a) => a.seriesId);
    expect(left.map((a) => a.id)).toEqual([series[0].id]);
});

test("arrastar na semana remarca, com desfazer, e o botão Remarcar faz o mesmo sem arrastar", async ({ page, psychologist }) => {
    const patient = await trpc<{ id: string }>(page, "patient.create", { nome: "Igor Arrasta" });
    const monday = mondayOfThisWeek();
    const wednesday = addDays(monday, 2);
    const { id } = await trpc<{ id: string }>(page, "appointment.create", {
        patientId: patient.id,
        date: monday.toISOString(),
        startTime: "09:00",
        endTime: "09:50",
        status: "confirmed",
        sessionType: "online",
        type: "individual",
    });
    const current = async () =>
        (await trpcQuery<ListedAppointment[]>(page, "appointment.list")).find((a) => a.id === id)!;

    await page.goto("/agendamento");
    await page.locator("#tab-week-view").click();
    const card = page.locator(`[data-day="${localKey(monday)}"] [data-appointment-id="${id}"]`);
    const target = page.locator(`[data-day="${localKey(wednesday)}"]`);
    await expect(card).toBeVisible();

    const from = (await card.boundingBox())!;
    const to = (await target.boundingBox())!;
    await page.mouse.move(from.x + from.width / 2, from.y + 20);
    await page.mouse.down();
    await page.mouse.move(from.x + from.width / 2 + 10, from.y + 30, { steps: 3 });
    await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 10 });
    await page.mouse.up();

    await expect(page.getByText(/Sessão movida para qua/)).toBeVisible();
    await expect(page.locator(`[data-day="${localKey(wednesday)}"] [data-appointment-id="${id}"]`)).toBeVisible();
    expect(inSp((await current()).date)).toBe(localKey(wednesday));
    await expect(page.getByRole("dialog")).toHaveCount(0);

    await page.getByRole("button", { name: "Desfazer" }).click();
    await expect(page.getByText("Remarcação desfeita.")).toBeVisible();
    await expect(card).toBeVisible();
    expect(inSp((await current()).date)).toBe(localKey(monday));

    await page.getByRole("button", { name: "Remarcar a sessão de Igor Arrasta" }).focus();
    await page.keyboard.press("Enter");
    const dialog = page.getByRole("dialog", { name: "Remarcar sessão" });
    await dialog.getByLabel("Início").fill("16:00");
    await dialog.getByLabel("Fim").fill("16:50");
    await dialog.getByRole("button", { name: "Remarcar" }).click();
    await expect(page.getByText(/Sessão movida para seg.*16:00/)).toBeVisible();
    expect((await current()).startTime).toBe("16:00");
});

test("cartão: confirmar com um clique e escolher o que aparece, lembrado ao reabrir", async ({ page, psychologist }) => {
    const patient = await trpc<{ id: string }>(page, "patient.create", { nome: "Júlia Cartão" });
    const tomorrow = addDays(new Date(), 1);
    tomorrow.setHours(0, 0, 0, 0);
    const { id } = await trpc<{ id: string }>(page, "appointment.create", {
        patientId: patient.id,
        date: tomorrow.toISOString(),
        startTime: "10:00",
        endTime: "10:50",
        status: "pending",
        sessionType: "in_person",
        type: "individual",
        notes: "Trazer o caderno",
    });
    const openTomorrow = async () => {
        await page.goto("/agendamento");
        await page.locator("#tab-day-view").click();
        await page.locator("#btn-next").click();
    };
    const card = page.locator(`[data-appointment-id="${id}"]`);
    const confirm = card.getByRole("button", { name: "Confirmado: sessão de Júlia Cartão" });

    await openTomorrow();
    await expect(card.getByText("A confirmar")).toBeVisible();
    await confirm.click();
    await expect(page.getByText("Sessão confirmada.")).toBeVisible();
    await expect(confirm).toHaveCount(0);
    await expect(card.getByText("Confirmado")).toBeVisible();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await page.getByRole("button", { name: "Desfazer" }).click();
    await expect(confirm).toBeVisible();

    await page.getByRole("button", { name: "Cartões" }).click();
    for (const name of ["Status", "Observações", "Botão Confirmado"]) {
        await page.getByRole("menuitemcheckbox", { name, exact: true }).click();
    }
    await page.keyboard.press("Escape");
    const onlyChosen = async () => {
        await expect(card.getByText("10:00 — 10:50")).toBeVisible();
        await expect(card.getByText("Individual")).toBeVisible();
        await expect(card.getByText("A confirmar")).toHaveCount(0);
        await expect(card.getByText("Trazer o caderno")).toHaveCount(0);
        await expect(confirm).toHaveCount(0);
    };
    await onlyChosen();
    await openTomorrow();
    await onlyChosen();
});
