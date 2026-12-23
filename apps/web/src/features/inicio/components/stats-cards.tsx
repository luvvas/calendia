import { useTranslation } from "react-i18next";
import { CalendarDays, CalendarRange, TrendingUp, Users } from "lucide-react";
import { StatsCards as GenericStatsCards } from "@/components/stats-cards";
import { formatCurrency } from "@/utils/format";

interface StatsCardsProps {
    isLoading?: boolean;
    sessionsToday: number;
    sessionsWeek: number;
    patientCount: number;
    monthIncome: number;
}

export function StatsCards({ sessionsToday, sessionsWeek, patientCount, monthIncome, isLoading }: StatsCardsProps) {
    const { t } = useTranslation("inicio");
    const stats = [
        {
            label: t("stats.today"),
            value: sessionsToday,
            icon: CalendarDays,
            color: "text-accent-foreground bg-accent",
        },
        {
            label: t("stats.week"),
            value: sessionsWeek,
            icon: CalendarRange,
            color: "text-primary bg-primary/10",
        },
        {
            label: t("stats.patients"),
            value: patientCount,
            icon: Users,
            color: "text-muted-foreground bg-secondary",
        },
        {
            label: t("stats.monthIncome"),
            value: formatCurrency(monthIncome),
            icon: TrendingUp,
            color: "text-highlight-foreground bg-highlight",
        },
    ];

    return <GenericStatsCards items={stats} isLoading={isLoading} />;
}
