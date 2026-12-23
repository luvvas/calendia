import { expect, newSession, test, trpc, trpcQuery } from "./fixtures";

type ClinicRow = { id: string; name: string; rooms: { id: string; name: string }[] };

test("clínica: cadastro, sala, convite aceito e agenda compartilhada sem dados do paciente", async ({ browser }) => {
    const ana = await newSession(browser, "Ana Dona Clinica");
    const bia = await newSession(browser, "Bia Convidada");

    await ana.page.goto("/clinicas");
    await expect(ana.page.getByText("Nenhuma clínica encontrada")).toBeVisible();
    await ana.page.locator("#btn-new-clinic").click();
    const form = ana.page.getByRole("dialog");
    await form.getByLabel("Nome da Clínica").fill("Clínica Harmonia E2E");
    await form.getByLabel("CNPJ").fill("12345678000190");
    await form.getByLabel("Telefone").fill("4133333333");
    await form.getByLabel("E-mail").fill("contato@harmonia.dev");
    await form.getByLabel("Endereço").fill("Av. Sete de Setembro, 1234");
    await form.getByLabel("Cidade").fill("Curitiba");
    await form.getByRole("button", { name: "Salvar" }).click();
    await expect(ana.page.getByText("Clínica cadastrada com sucesso!")).toBeVisible();

    await ana.page.getByRole("row", { name: /Clínica Harmonia E2E/ }).getByTitle("Editar").click();
    const edit = ana.page.getByRole("dialog");
    await edit.getByRole("tab", { name: "Salas" }).click();
    await edit.getByPlaceholder("Ex.: Sala 1, Sala Azul, Ludoterapia").fill("Sala Azul");
    await edit.getByRole("button", { name: "Adicionar" }).click();
    await expect(edit.getByText("Sala Azul")).toBeVisible();
    await edit.getByPlaceholder("Ex.: Sala 1, Sala Azul, Ludoterapia").fill("Sala Azul");
    await edit.getByRole("button", { name: "Adicionar" }).click();
    await expect(ana.page.getByText("Já existe uma sala com esse nome.")).toBeVisible();

    await edit.getByRole("tab", { name: "Psicólogos" }).click();
    await edit.getByPlaceholder("email.do.psicologo@email.com").fill(bia.user.email);
    await edit.getByRole("button", { name: "Convidar" }).click();
    await expect(ana.page.getByText(/Convite enviado/)).toBeVisible();

    await bia.page.goto("/clinicas");
    await expect(bia.page.getByText("Convite para a clínica Clínica Harmonia E2E")).toBeVisible();
    await bia.page.getByRole("button", { name: "Aceitar" }).click();
    await expect(bia.page.getByText("Convite aceito. A clínica foi adicionada à sua lista.")).toBeVisible();
    await expect(bia.page.getByRole("cell", { name: /Clínica Harmonia E2E/ })).toBeVisible();

    const [clinic] = await trpcQuery<ClinicRow[]>(ana.page, "clinic.list");
    const room = clinic.rooms.find((r) => r.name === "Sala Azul")!;
    const { id: patientId } = await trpc<{ id: string }>(ana.page, "patient.create", { nome: "Paciente Secreto" });
    const date = new Date();
    date.setHours(0, 0, 0, 0);
    await trpc(ana.page, "appointment.create", {
        patientId,
        date: date.toISOString(),
        startTime: "07:00",
        endTime: "07:50",
        status: "confirmed",
        sessionType: "in_person",
        type: "individual",
        isRecurring: false,
        roomId: room.id,
        notes: "nota privada",
    });

    await bia.page.goto("/agendamento");
    await bia.page.locator("#tab-day-view").click();
    await expect(bia.page.getByText("Consulta reservada").first()).toBeVisible();
    await expect(bia.page.getByText("Paciente Secreto")).toHaveCount(0);
    await expect(bia.page.getByText("nota privada")).toHaveCount(0);

    await bia.page.getByLabel("Só os meus agendamentos").click();
    await expect(bia.page.getByText("Consulta reservada")).toHaveCount(0);

    await ana.context.close();
    await bia.context.close();
});

test("espaços: conta sem clínica vê o próprio consultório e nenhum filtro", async ({ browser }) => {
    const ana = await newSession(browser, "Ana Sozinha");
    await ana.page.goto("/pacientes");
    await ana.page.getByRole("button", { name: "Espaço de trabalho: Consultório de Ana" }).click();
    await expect(ana.page.getByRole("menuitem", { name: "Cadastrar clínica" })).toBeVisible();
    await expect(ana.page.getByRole("menuitemradio")).toHaveCount(0);
    await ana.page.keyboard.press("Escape");
    await ana.page.locator("#btn-new-patient").click();
    await expect(ana.page.getByRole("dialog").getByLabel("Nome Completo *")).toBeVisible();
    await expect(ana.page.getByLabel("Local de atendimento")).toHaveCount(0);
    await ana.context.close();
});

test("espaços: trocar de espaço filtra as telas e o conflito de horário vale para todos", async ({ browser }) => {
    const { page, context } = await newSession(browser, "Ana Dois Espacos");
    const clinic = await trpc<{ id: string }>(page, "clinic.create", {
        name: "Clínica Espaço E2E",
        cnpj: "12345678000190",
        phone: "4133333333",
        email: "contato@espaco.dev",
        address: "Rua Um, 10",
        city: "Curitiba",
    });
    await trpc(page, "clinic.addRoom", { clinicId: clinic.id, name: "Sala Única" });
    const own = await trpc<{ id: string }>(page, "patient.create", { nome: "Paciente Particular" });
    await trpc(page, "patient.create", { nome: "Paciente da Clinica", clinicId: clinic.id });
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    await trpc(page, "appointment.create", {
        patientId: own.id,
        date: today.toISOString(),
        startTime: "07:00",
        endTime: "07:50",
        status: "confirmed",
        sessionType: "online",
        type: "individual",
        isRecurring: false,
    });
    const switchTo = async (name: string) => {
        await page.getByRole("button", { name: /^Espaço de trabalho/ }).click();
        await page.getByRole("menuitemradio", { name }).click();
    };

    await page.goto("/pacientes");
    await expect(page.getByRole("cell", { name: "Paciente Particular" }).first()).toBeVisible();
    await expect(page.getByRole("cell", { name: "Paciente da Clinica" }).first()).toBeVisible();

    await switchTo("Clínica Espaço E2E");
    await expect(page.getByText("Paciente da Clinica")).toBeVisible();
    await expect(page.getByText("Paciente Particular")).toHaveCount(0);
    await page.reload();
    await expect(page.getByText("Paciente da Clinica")).toBeVisible();
    await expect(page.getByText("Paciente Particular")).toHaveCount(0);

    await page.locator("#btn-new-patient").click();
    const form = page.getByRole("dialog");
    await expect(form.getByLabel("Local de atendimento")).toHaveText("Clínica Espaço E2E");
    await form.getByLabel("Nome Completo *").fill("Paciente Novo Aqui");
    await form.getByRole("button", { name: /Salvar|Cadastrar/ }).click();
    await expect(page.getByText("Paciente cadastrado com sucesso!")).toBeVisible();
    await expect(page.getByRole("cell", { name: "Paciente Novo Aqui" })).toBeVisible();

    await page.goto("/inicio");
    await expect(page.getByText("Você não tem sessões hoje em Clínica Espaço E2E.")).toBeVisible();

    await page.goto("/agendamento");
    await page.locator("#tab-day-view").click();
    await expect(page.getByText("Nenhuma sessão em Clínica Espaço E2E neste dia.")).toBeVisible();
    await page.locator("#btn-new-appointment").click();
    const session = page.getByRole("dialog");
    await session.getByLabel("Canal de Atendimento").click();
    await page.getByRole("option", { name: "Presencial" }).click();
    await expect(session.getByLabel("Local")).toHaveText("Clínica Espaço E2E");
    await session.getByLabel("Sala").click();
    await page.getByRole("option", { name: "Sala Única" }).click();
    await session.getByLabel("Início").fill("07:10");
    await expect(session.getByText(/Você já tem sessão .* com Paciente Particular/)).toBeVisible();
    await session.getByRole("button", { name: "Cancelar" }).click();

    await page.getByRole("button", { name: "Ver todos os espaços" }).click();
    await expect(page.getByText("Paciente Particular")).toBeVisible();

    await page.goto("/pacientes");
    await page.getByLabel("Local de Paciente Particular").click();
    await page.getByRole("option", { name: "Clínica Espaço E2E" }).click();
    await expect(page.getByText("Local atualizado.")).toBeVisible();
    await switchTo("Clínica Espaço E2E");
    await expect(page.getByText("Paciente Particular")).toBeVisible();

    await trpc(page, "clinic.delete", { id: clinic.id });
    await page.reload();
    await expect(page.getByRole("button", { name: "Espaço de trabalho: Consultório de Ana" })).toBeVisible();
    await expect(page.getByText("Paciente Particular")).toBeVisible();
    await context.close();
});

test("espaços: a sala escolhida não se perde ao selecionar paciente de outro local", async ({ browser }) => {
    const { page, context } = await newSession(browser, "Ana Sala Escolhida");
    const input = { cnpj: "12345678000190", phone: "4133333333", email: "a@sala.dev", address: "Rua Um, 10", city: "Curitiba" };
    const withRoom = await trpc<{ id: string }>(page, "clinic.create", { ...input, name: "Clínica Com Sala" });
    const noRoom = await trpc<{ id: string }>(page, "clinic.create", { ...input, name: "Clínica Sem Sala" });
    await trpc(page, "clinic.addRoom", { clinicId: withRoom.id, name: "Sala Única" });
    await trpc(page, "patient.create", { nome: "Paciente Outro Local", clinicId: noRoom.id });

    await page.goto("/agendamento");
    await page.locator("#btn-new-appointment").click();
    const session = page.getByRole("dialog");
    await session.getByLabel("Canal de Atendimento").click();
    await page.getByRole("option", { name: "Presencial" }).click();
    await expect(session.getByLabel("Local")).toHaveText("Clínica Com Sala");
    await session.getByLabel("Sala").click();
    await page.getByRole("option", { name: "Sala Única" }).click();
    await session.getByLabel("Paciente").click();
    await page.getByRole("option", { name: "Paciente Outro Local" }).click();
    await expect(session.getByLabel("Paciente")).toHaveText("Paciente Outro Local");
    await expect(session.getByLabel("Local")).toHaveText("Clínica Com Sala");
    await expect(session.getByLabel("Sala")).toHaveText("Sala Única");
    await context.close();
});
