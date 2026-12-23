import { CalendarDays, CalendarRange, TrendingUp, Users } from "lucide-react";
import { StatsCards as GenericStatsCards } from "@/components/stats-cards";
import { formatCurrency } from "@/utils/format";

interface StatsCardsProps {
    isLoading?: boolean;
    sessionsToday: number;
    sessionsWeek: number;
    patientCount: number;
    monthIncome: number;
    incomeLabel: string;
}

export function StatsCards({ sessionsToday, sessionsWeek, patientCount, monthIncome, incomeLabel, isLoading }: StatsCardsProps) {
    const stats = [
        {
            label: "Sessões hoje",
            value: sessionsToday,
            icon: CalendarDays,
            color: "text-accent-foreground bg-accent",
        },
        {
            label: "Sessões na semana",
            value: sessionsWeek,
            icon: CalendarRange,
            color: "text-primary bg-primary/10",
        },
        {
            label: "Pacientes",
            value: patientCount,
            icon: Users,
            color: "text-muted-foreground bg-secondary",
        },
        {
            label: incomeLabel,
            value: formatCurrency(monthIncome),
            icon: TrendingUp,
            color: "text-highlight-foreground bg-highlight",
        },
    ];

    return <GenericStatsCards items={stats} isLoading={isLoading} />;
}
