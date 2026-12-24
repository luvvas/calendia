const TAB_BY_FIELD = {
    nome: "identidade",
    cpf: "identidade",
    dataNascimento: "identidade",
    email: "local",
    telefone: "local",
    valorSessao: "contrato",
    dataInicioAcompanhamento: "contrato",
} as const;

export type PatientFormTab = "identidade" | "local" | "responsavel" | "contrato";

export function tabWithError(errors: Record<string, unknown>, current: PatientFormTab): PatientFormTab {
    const tabs: PatientFormTab[] = Object.entries(TAB_BY_FIELD)
        .filter(([field]) => errors[field])
        .map(([, tab]) => tab);
    return tabs.includes(current) ? current : tabs[0] ?? current;
}
