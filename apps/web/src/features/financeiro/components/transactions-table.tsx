import { useTranslation } from "react-i18next";
import { Pencil, Trash2, CheckCircle2, Clock, FileDown, DollarSign } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CoinJar } from "@/components/brand/office-objects";
import { DataTable, type DataTableColumn } from "@/components/data-table";
import { dateFormat } from "@/i18n/format";
import { formatCurrency } from "@/utils/format";
import type { Transaction } from "../types";

interface TransactionsTableProps {
    data: Transaction[];
    isLoading?: boolean;
    type: "income" | "expense" | "all";
    onEdit: (transaction: Transaction) => void;
    onDelete: (id: string, description: string) => void;
}

export function TransactionsTable({ data, isLoading, type, onEdit, onDelete }: TransactionsTableProps) {
    const { t } = useTranslation("financeiro");
    const dayFormat = dateFormat({ timeZone: "UTC" });
    const columns: DataTableColumn<Transaction>[] = [
        {
            header: t("table.date"),
            className: "w-[12%]",
            render: (row) => dayFormat.format(row.date),
        },
        {
            header: t("table.description"),
            className: "w-[28%]",
            render: (row) => (
                <div>
                    <div className="font-medium text-foreground">{row.description}</div>
                    {row.patientNome && <div className="text-xs text-muted-foreground">{t("table.patient", { name: row.patientNome })}</div>}
                </div>
            ),
        },
        {
            header: t("table.category"),
            className: "w-[12%]",
            render: (row) => row.category ? <Badge variant="secondary" className="font-normal">{row.category}</Badge> : "—",
        },
        {
            header: t("table.status"),
            className: "w-[18%]",
            render: (row) => {
                const isPaid = row.status === "paid";
                const isIncome = row.type === "income";
                const label = isPaid
                    ? (isIncome ? t("status.received") : t("status.paid"))
                    : (isIncome ? t("status.toReceive") : t("status.toPay"));

                return (
                    <Badge
                        variant={isPaid ? "default" : "outline"}
                        className={`gap-1.5 font-medium ${isPaid ? "bg-emerald-500/15 text-emerald-700 hover:bg-emerald-500/20 shadow-none border-transparent" : "text-amber-700 border-amber-200 bg-amber-50"}`}
                    >
                        {isPaid ? <CheckCircle2 className="size-3" /> : <Clock className="size-3" />}
                        {label}
                    </Badge>
                );
            }
        },
        {
            header: t("table.amount"),
            className: "w-[18%]",
            render: (row) => (
                <span className={`font-semibold ${row.type === "income" ? "text-emerald-600" : "text-rose-600"}`}>
                    {row.type === "income" ? "+" : "-"} {formatCurrency(row.amount)}
                </span>
            ),
        },
        {
            header: "",
            className: "w-[12%] text-right",
            render: (row) => (
                <div className="flex justify-end items-center gap-1">
                    <Button
                        variant="ghost"
                        size="icon"
                        className="size-8"
                        title={t("table.edit")}
                        onClick={(e) => {
                            e.stopPropagation();
                            onEdit(row);
                        }}
                    >
                        <Pencil className="size-3.5 text-muted-foreground hover:text-foreground transition-colors" />
                    </Button>
                    <Button
                        variant="ghost"
                        size="icon"
                        className="size-8 text-destructive hover:text-destructive hover:bg-destructive/10"
                        title={t("table.delete")}
                        onClick={(e) => {
                            e.stopPropagation();
                            onDelete(row.id, row.description);
                        }}
                    >
                        <Trash2 className="size-3.5 transition-colors" />
                    </Button>
                </div>
            )
        }
    ];

    return (
        <DataTable
            data={data}
            isLoading={isLoading}
            columns={columns}
            searchPlaceholder={t(`table.${type}.search`)}
            searchFilter={(row, term) => row.description.toLowerCase().includes(term.toLowerCase())}
            emptyState={{
                title: t(`table.${type}.emptyTitle`),
                description: t(`table.${type}.emptyDescription`),
                icon: type === "expense" ? FileDown : DollarSign,
                art: <CoinJar className="h-28" />,
            }}
        />
    );
}
