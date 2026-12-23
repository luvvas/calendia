import type { TFunction } from "i18next";
import type { CsvField, CsvMappings } from "@/components/csv-import/types";
import type { RouterInputs } from "@/lib/trpc";
import { parseDate } from "@/utils/csv";

const PATIENT_CSV_FIELDS = [
    { id: "nome", labelKey: "csv.name", required: true },
    { id: "email", labelKey: "csv.email" },
    { id: "telefone", labelKey: "csv.phone" },
    { id: "dataNascimento", labelKey: "csv.birthDate" },
    { id: "cidade", labelKey: "csv.city" },
    { id: "cpf", labelKey: "csv.cpf" },
    { id: "valorSessao", labelKey: "csv.sessionPrice" },
    { id: "modeloCobranca", labelKey: "csv.billingModel" },
    { id: "nomeSocial", labelKey: "csv.socialName" },
    { id: "rg", labelKey: "csv.rg" },
    { id: "profissao", labelKey: "csv.occupation" },
    { id: "endereco", labelKey: "csv.address" },
    { id: "cep", labelKey: "csv.cep" },
    { id: "uf", labelKey: "csv.uf" },
    { id: "contatoEmergencia", labelKey: "csv.emergencyContact" },
    { id: "respLegalNome", labelKey: "csv.guardianName" },
    { id: "respLegalParentesco", labelKey: "csv.guardianRelationship" },
    { id: "respLegalCpf", labelKey: "csv.guardianCpf" },
    { id: "respLegalTelefone", labelKey: "csv.guardianPhone" },
    { id: "respLegalEmail", labelKey: "csv.guardianEmail" },
    { id: "servicoContratadoTipo", labelKey: "csv.service" },
    { id: "dataInicioAcompanhamento", labelKey: "csv.startDate" },
    { id: "formaPagamento", labelKey: "csv.paymentMethod" },
    { id: "formaPagamentoDetalhe", labelKey: "csv.paymentDetail" },
    { id: "responsavelFinanceiroTipo", labelKey: "csv.payerType" },
    { id: "responsavelFinanceiroDetalhe", labelKey: "csv.payerDetail" },
    { id: "origemContato", labelKey: "csv.source" },
    { id: "origemContatoDetalhe", labelKey: "csv.sourceDetail" },
] as const satisfies readonly { id: string; labelKey: string; required?: boolean }[];

export type PatientCsvFieldId = (typeof PATIENT_CSV_FIELDS)[number]["id"];

export function patientCsvFields(t: TFunction<"pacientes">): CsvField<PatientCsvFieldId>[] {
    return PATIENT_CSV_FIELDS.map((field) => ({
        id: field.id,
        label: t(field.labelKey),
        required: "required" in field,
    }));
}

type PatientImportRow = RouterInputs["patient"]["createMany"][number];

export function mapCsvRowsToPatients(
    rows: string[][],
    mappings: CsvMappings<PatientCsvFieldId>
): PatientImportRow[] {
    const columnOf: Partial<Record<PatientCsvFieldId, number>> = {};
    for (const [column, fieldId] of Object.entries(mappings)) {
        if (fieldId !== "skip") columnOf[fieldId] = parseInt(column, 10);
    }
    const cell = (row: string[], field: PatientCsvFieldId): string | null => {
        const index = columnOf[field];
        if (index === undefined) return null;
        return String(row[index] ?? "").trim() || null;
    };
    const date = (row: string[], field: PatientCsvFieldId) => {
        const value = cell(row, field);
        return value ? parseDate(value) : null;
    };

    return rows
        .filter((row) => row.some((value) => value !== null && value !== ""))
        .map((row) => ({
            nome: cell(row, "nome") ?? "",
            email: cell(row, "email"),
            telefone: cell(row, "telefone"),
            dataNascimento: date(row, "dataNascimento"),
            cpf: cell(row, "cpf"),
            cidade: cell(row, "cidade"),
            valorSessao: cell(row, "valorSessao"),
            modeloCobranca: cell(row, "modeloCobranca"),
            nomeSocial: cell(row, "nomeSocial"),
            rg: cell(row, "rg"),
            profissao: cell(row, "profissao"),
            endereco: cell(row, "endereco"),
            cep: cell(row, "cep"),
            uf: cell(row, "uf"),
            contatoEmergencia: cell(row, "contatoEmergencia"),
            respLegalNome: cell(row, "respLegalNome"),
            respLegalParentesco: cell(row, "respLegalParentesco"),
            respLegalCpf: cell(row, "respLegalCpf"),
            respLegalTelefone: cell(row, "respLegalTelefone"),
            respLegalEmail: cell(row, "respLegalEmail"),
            servicoContratadoTipo: cell(row, "servicoContratadoTipo"),
            dataInicioAcompanhamento: date(row, "dataInicioAcompanhamento"),
            formaPagamento: cell(row, "formaPagamento"),
            formaPagamentoDetalhe: cell(row, "formaPagamentoDetalhe"),
            responsavelFinanceiroTipo: cell(row, "responsavelFinanceiroTipo"),
            responsavelFinanceiroDetalhe: cell(row, "responsavelFinanceiroDetalhe"),
            origemContato: cell(row, "origemContato"),
            origemContatoDetalhe: cell(row, "origemContatoDetalhe"),
        }));
}
