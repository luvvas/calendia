import { CalendarDays, Clock, UserCheck, AlertCircle } from "lucide-react";
import type { Appointment } from "../types";
import { getMonday, isSameDay } from "../lib/dates";
import { StatsCards as GenericStatsCards } from "@/components/stats-cards";

interface StatsCardsProps {
    isLoading?: boolean;
    appointments: Appointment[];
    selectedDate: Date;
}

export function StatsCards({ appointments, selectedDate, isLoading }: StatsCardsProps) {
    const today = new Date();
    const weekStart = getMonday(selectedDate);
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekStart.getDate() + 7);

    let todayCount = 0;
    let weekCount = 0;
    let confirmed = 0;
    let pending = 0;
    for (const a of appointments) {
        if (a.status === "cancelado") continue;
        const date = new Date(a.date);
        if (isSameDay(date, today)) todayCount++;
        if (date < weekStart || date >= weekEnd) continue;
        weekCount++;
        if (a.status === "confirmado") confirmed++;
        else if (a.status === "pendente") pending++;
    }

    const stats = [
        {
            label: "Sessões hoje",
            value: todayCount,
            icon: CalendarDays,
            color: "text-accent-foreground bg-accent",
        },
        {
            label: "Total na semana",
            value: weekCount,
            icon: Clock,
            color: "text-primary bg-primary/10",
        },
        {
            label: "Confirmadas na semana",
            value: confirmed,
            icon: UserCheck,
            color: "text-muted-foreground bg-secondary",
        },
        {
            label: "Pendentes na semana",
            value: pending,
            icon: AlertCircle,
            color: "text-highlight-foreground bg-highlight",
        },
    ];

    return <GenericStatsCards items={stats} isLoading={isLoading} />;
}
