import { useTranslation } from "react-i18next";
import { TrendingUp, TrendingDown, Wallet, Calendar } from "lucide-react";
import { StatsCards as GenericStatsCards } from "@/components/stats-cards";
import { formatCurrency } from "@/utils/format";
import type { Transaction } from "../types";

interface StatsCardsProps {
    isLoading?: boolean;
    transactions: Transaction[];
}

export function StatsCards({ transactions, isLoading }: StatsCardsProps) {
    const { t } = useTranslation("financeiro");
    let income = 0;
    let expenses = 0;
    for (const tx of transactions) {
        if (tx.type === "income") income += Number(tx.amount);
        else if (tx.type === "expense") expenses += Number(tx.amount);
    }

    const balance = income - expenses;

    const stats = [
        {
            label: t("stats.income"),
            value: formatCurrency(income),
            icon: TrendingUp,
            color: "text-emerald-600 bg-emerald-500/10",
        },
        {
            label: t("stats.expenses"),
            value: formatCurrency(expenses),
            icon: TrendingDown,
            color: "text-rose-600 bg-rose-500/10",
        },
        {
            label: t("stats.balance"),
            value: formatCurrency(balance),
            icon: Wallet,
            color: balance >= 0 ? "text-primary bg-primary/10" : "text-rose-600 bg-rose-500/10",
        },
        {
            label: t("stats.transactions"),
            value: String(transactions.length),
            icon: Calendar,
            color: "text-muted-foreground bg-secondary",
        },
    ];

    return <GenericStatsCards items={stats} isLoading={isLoading} />;
}
