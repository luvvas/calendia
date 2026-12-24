import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { endOfMonth, format, startOfDay, startOfMonth } from "date-fns";
import { Home } from "lucide-react";
import { AppHeader } from "@/components/layout/app-header";
import { LoadError } from "@/components/load-error";
import { trpc, type RouterOutputs } from "@/lib/trpc";
import { useSession } from "@/lib/auth-client";
import { STATUS_FROM_API } from "@/features/agendamento/types";
import { dayKey } from "@/features/agendamento/lib/dates";
import { FirstSteps } from "./components/first-steps";
import { StatsCards } from "./components/stats-cards";
import { WelcomeBanner } from "./components/welcome-banner";
import { UpcomingSessions } from "./components/upcoming-sessions";
import { QuickLinks } from "./components/quick-links";
import { Birthdays } from "./components/birthdays";
import { PendingPayments } from "./components/pending-payments";
import { UnsignedRecords } from "./components/unsigned-records";
import type { HomeSession } from "./types";

type SummarySession = RouterOutputs["home"]["summary"]["week"][number];

function toHomeSession(row: SummarySession): HomeSession {
    return {
        id: row.id,
        dayKey: dayKey(row.date),
        startTime: row.startTime,
        endTime: row.endTime,
        patientName: row.patientNome ?? "",
        status: STATUS_FROM_API[row.status] ?? "pendente",
        sessionType: row.sessionType,
    };
}

function hiddenCount(panel?: { total: number; items: unknown[] }) {
    return panel ? panel.total - panel.items.length : 0;
}

function useCurrentMinute() {
    const [now, setNow] = useState(() => new Date());
    useEffect(() => {
        const timer = window.setInterval(() => setNow(new Date()), 60_000);
        return () => window.clearInterval(timer);
    }, []);
    return now;
}

export function InicioPage() {
    const { t } = useTranslation("inicio");
    const { data: session } = useSession();

    const now = useCurrentMinute();
    const todayKey = format(now, "yyyy-MM-dd");

    const { data: summary, isPending, isError, refetch } = trpc.home.summary.useQuery(
        { today: todayKey, monthStart: startOfMonth(now), monthEnd: endOfMonth(now) },
        { staleTime: 0 }
    );

    const week = useMemo(() => summary?.week.map(toHomeSession), [summary]);
    const upcoming = useMemo(() => (summary?.upcoming ?? []).map(toHomeSession), [summary]);
    const today = startOfDay(now);

    const firstName = session?.user?.name?.split(" ")[0];

    return (
        <>
            <AppHeader
                title={t("title")}
                description={t("description")}
                icon={Home}
            />

            <div className="flex flex-1 flex-col gap-4 p-4 lg:p-6">
                <WelcomeBanner firstName={firstName} now={now} sessions={week} />

                {isError && !summary ? (
                    <LoadError onRetry={() => void refetch()} />
                ) : (
                    <>
                        {summary && <FirstSteps patientCount={summary.patientCount} hasAppointments={summary.hasAppointments} />}

                        <StatsCards
                            sessionsToday={(week ?? []).filter((s) => s.dayKey === todayKey).length}
                            sessionsWeek={week?.length ?? 0}
                            patientCount={summary?.patientCount ?? 0}
                            monthIncome={summary?.monthIncome ?? 0}
                            isLoading={isPending}
                        />

                        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
                            <div className="lg:col-span-2">
                                <UpcomingSessions sessions={upcoming} todayKey={todayKey} isLoading={isPending} />
                            </div>
                            <div className="lg:col-span-1">
                                <QuickLinks />
                            </div>
                        </div>

                        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
                            <Birthdays
                                birthdays={summary?.birthdays.items ?? []}
                                hiddenCount={hiddenCount(summary?.birthdays)}
                                isLoading={isPending}
                            />
                            <PendingPayments
                                payments={(summary?.pendingPayments.items ?? []).map((p) => ({
                                    ...p,
                                    isOverdue: p.source === "charge" ? p.overdueTotal > 0 : startOfDay(p.date) < today,
                                }))}
                                total={summary?.pendingPayments.total ?? 0}
                                chargeCount={summary?.pendingPayments.chargeCount ?? 0}
                                sessionsToReceive={summary?.pendingPayments.sessionsToReceive ?? 0}
                                transactionsToReceive={summary?.pendingPayments.transactionsToReceive ?? 0}
                                isLoading={isPending}
                            />
                            <UnsignedRecords
                                records={(summary?.unsignedRecords.items ?? []).map((r) => ({ ...r, patientNome: r.patientNome ?? t("patientFallback") }))}
                                hiddenCount={hiddenCount(summary?.unsignedRecords)}
                                isLoading={isPending}
                            />
                        </div>
                    </>
                )}
            </div>
        </>
    );
}
