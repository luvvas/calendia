import { useTranslation } from "react-i18next";
import { useMemo, useState } from "react";
import { PieChart, Pie } from "recharts";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import {
    ChartContainer,
    ChartTooltip,
    ChartTooltipContent,
    type ChartConfig,
} from "@/components/ui/chart";
import { formatCurrency } from "@/utils/format";
import { TransactionTypeSelect } from "./transaction-type-select";
import type { Transaction, TransactionTypeFilter } from "../types";

interface CategoryPieChartProps {
    transactions: Transaction[];
}

const PALETTES: Record<TransactionTypeFilter, string[]> = {
    all: [
        "var(--chart-1)",
        "var(--chart-2)",
        "var(--chart-3)",
        "var(--chart-4)",
        "var(--chart-5)",
        "color-mix(in oklch, var(--chart-2) 55%, white)",
        "color-mix(in oklch, var(--chart-1) 70%, black)",
    ],
    income: [
        "var(--color-emerald-500)",
        "var(--color-emerald-400)",
        "var(--color-emerald-300)",
        "var(--color-emerald-600)",
        "var(--color-emerald-700)",
        "var(--color-emerald-200)",
        "var(--color-emerald-900)",
    ],
    expense: [
        "var(--color-rose-500)",
        "var(--color-rose-400)",
        "var(--color-rose-300)",
        "var(--color-rose-600)",
        "var(--color-rose-700)",
        "var(--color-rose-200)",
        "var(--color-rose-900)",
    ],
};

export function CategoryPieChart({ transactions }: CategoryPieChartProps) {
    const { t } = useTranslation("financeiro");
    const [typeFilter, setTypeFilter] = useState<TransactionTypeFilter>("all");

    const chartData = useMemo(() => {
        const summary: Record<string, number> = {};

        transactions.forEach((tx) => {
            if (typeFilter !== "all" && tx.type !== typeFilter) {
                return;
            }
            const category = tx.category || t("charts.otherCategory");
            summary[category] = (summary[category] || 0) + Number(tx.amount);
        });

        const activePalette = PALETTES[typeFilter];

        return Object.entries(summary)
            .sort(([, a], [, b]) => b - a)
            .map(([category, amount], index) => ({
                category,
                amount,
                fill: activePalette[index % activePalette.length],
            }));
    }, [transactions, typeFilter, t]);

    const chartConfig = {
        amount: { label: t("charts.amount") },
    } satisfies ChartConfig;

    return (
        <Card className="flex flex-col h-full">
            <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
                <div className="grid gap-1">
                    <CardTitle className="text-sm font-medium">{t("charts.distribution")}</CardTitle>
                    <CardDescription className="text-xs">{t("charts.byCategory")}</CardDescription>
                </div>
                <TransactionTypeSelect value={typeFilter} onChange={setTypeFilter} />
            </CardHeader>
            <CardContent className="flex-1 pb-4">
                {chartData.length === 0 ? (
                    <div className="flex h-[250px] w-full items-center justify-center text-xs text-muted-foreground">
                        {t("charts.empty")}
                    </div>
                ) : (
                    <ChartContainer
                        config={chartConfig}
                        className="mx-auto aspect-square max-h-[250px]"
                    >
                        <PieChart>
                            <ChartTooltip
                                cursor={false}
                                content={
                                    <ChartTooltipContent
                                        hideLabel
                                        formatter={(value, name) => (
                                            <>
                                                <span className="text-muted-foreground">{String(name)}:</span>
                                                <span className="font-mono font-medium text-foreground ml-auto">{formatCurrency(Number(value), { whole: true })}</span>
                                            </>
                                        )}
                                    />
                                }
                            />
                            <Pie
                                data={chartData}
                                dataKey="amount"
                                nameKey="category"
                                stroke="var(--card)"
                                strokeWidth={2}
                            />
                        </PieChart>
                    </ChartContainer>
                )}
            </CardContent>
        </Card>
    );
}
