import * as z from "zod/v3";
import type { CsvField, CsvMappings } from "@/components/csv-import/types";
import { i18n } from "@/i18n";
import { parseCurrency, parseDate, parseStatus } from "@/utils/csv";

const FIELD_IDS = ["date", "description", "category", "status", "amount"] as const;

export type TransactionCsvFieldId = (typeof FIELD_IDS)[number];

export function transactionCsvFields(): CsvField<TransactionCsvFieldId>[] {
    return FIELD_IDS.map((id) => ({ id, label: i18n.t(`financeiro:csv.${id}`), required: true }));
}

export const transactionRowSchema = z.object({
    date: z.date(),
    description: z.string().min(1),
    category: z.string(),
    amount: z.number().nonnegative(),
    type: z.enum(["income", "expense"]),
    status: z.enum(["paid", "pending"]),
});

export type TransactionRow = z.infer<typeof transactionRowSchema>;

export function mapCsvRowsToTransactions(
    rows: string[][],
    mappings: CsvMappings<TransactionCsvFieldId>
): TransactionRow[] {
    const columnOf: Partial<Record<TransactionCsvFieldId, number>> = {};
    for (const [column, fieldId] of Object.entries(mappings)) {
        if (fieldId !== "skip") columnOf[fieldId] = parseInt(column, 10);
    }
    const cell = (row: string[], field: TransactionCsvFieldId) => {
        const index = columnOf[field];
        return index === undefined ? "" : String(row[index] ?? "");
    };

    return rows
        .filter((row) => row.some((value) => value !== null && value !== ""))
        .map((row, index) => {
            const amount = parseCurrency(cell(row, "amount"));
            const rawDate = cell(row, "date");
            const date = parseDate(rawDate);
            if (!date) {
                throw new Error(i18n.t("financeiro:csv.invalidDate", { line: index + 2, value: rawDate }));
            }
            return transactionRowSchema.parse({
                date,
                description: cell(row, "description") || "Sem descrição",
                category: cell(row, "category"),
                amount: Math.abs(amount),
                type: amount >= 0 ? "income" : "expense",
                status: parseStatus(cell(row, "status") || "paid"),
            });
        });
}
