import { useEffect, useMemo, useState } from "react";
import { addDays, differenceInCalendarDays, endOfMonth, format, parseISO, startOfDay, startOfMonth, startOfWeek } from "date-fns";
import { Home } from "lucide-react";
import { AppHeader } from "@/components/layout/app-header";
import { trpc } from "@/lib/trpc";
import { useWorkspace } from "@/features/espacos/use-workspace";
import { OWN_SPACE } from "@/features/espacos/workspace";
import { useSession } from "@/lib/auth-client";
import { STATUS_FROM_API } from "@/features/agendamento/types";
import { dayKey } from "@/features/agendamento/lib/dates";
import { StatsCards } from "./components/stats-cards";
import { WelcomeBanner } from "./components/welcome-banner";
import { UpcomingSessions } from "./components/upcoming-sessions";
import { QuickLinks } from "./components/quick-links";
import { Birthdays, type HomeBirthday } from "./components/birthdays";
import { PendingPayments, type HomePendingPayment } from "./components/pending-payments";
import { UnsignedRecords, type HomeUnsignedRecord } from "./components/unsigned-records";
import type { HomeSession } from "./types";

const MAX_UPCOMING = 8;
const MAX_PER_PANEL = 5;
const BIRTHDAY_WINDOW_DAYS = 30;

function useCurrentMinute() {
    const [now, setNow] = useState(() => new Date());
    useEffect(() => {
        const timer = window.setInterval(() => setNow(new Date()), 60_000);
        return () => window.clearInterval(timer);
    }, []);
    return now;
}

export function InicioPage() {
    const { data: session } = useSession();

    const now = useCurrentMinute();
    const todayKey = format(now, "yyyy-MM-dd");

    const appointmentsQuery = trpc.appointment.list.useQuery();
    const patientsQuery = trpc.patient.list.useQuery();
    const transactionsQuery = trpc.financial.list.useQuery();
    const recordsQuery = trpc.clinicalRecord.list.useQuery();
    const dbAppointments = appointmentsQuery.data;
    const workspace = useWorkspace();
    const allPatients = patientsQuery.data;
    const dbPatients = useMemo(
        () => allPatients?.filter((p) => workspace.includes(workspace.spaceOfPatient(p.clinicId))),
        [allPatients, workspace]
    );
    const dbAllTransactions = transactionsQuery.data;
    const dbRecords = recordsQuery.data;

    const myId = session?.user?.id;
    const sessions: HomeSession[] = useMemo(
        () =>
            (dbAppointments ?? [])
                .filter((app) => app.psychologistId === myId)
                .map((app) => ({
                    id: app.id,
                    dayKey: dayKey(new Date(app.date)),
                    startTime: app.startTime,
                    endTime: app.endTime,
                    patientName: app.patient?.nome ?? "Consulta reservada",
                    status: STATUS_FROM_API[app.status] ?? "pendente",
                    clinicId: app.clinicId,
                    patientClinicId: app.patient?.clinicId,
                    sessionType: (app.sessionType as HomeSession["sessionType"]) ?? undefined,
                }))
                .filter((s) => workspace.includes(workspace.spaceOfSession(s))),
        [dbAppointments, myId, workspace]
    );

    const active = sessions.filter((s) => s.status !== "cancelado");

    const weekStart = format(startOfWeek(now, { weekStartsOn: 1 }), "yyyy-MM-dd");
    const weekEnd = format(addDays(startOfWeek(now, { weekStartsOn: 1 }), 6), "yyyy-MM-dd");

    const sessionsToday = active.filter((s) => s.dayKey === todayKey).length;
    const sessionsWeek = active.filter((s) => s.dayKey >= weekStart && s.dayKey <= weekEnd).length;

    const upcoming = active
        .filter((s) => s.dayKey >= todayKey && s.status !== "concluido")
        .sort((a, b) => a.dayKey.localeCompare(b.dayKey) || a.startTime.localeCompare(b.startTime))
        .slice(0, MAX_UPCOMING);

    const monthStart = startOfMonth(now);
    const monthEnd = endOfMonth(now);
    let monthIncome = 0;
    for (const t of dbAllTransactions ?? []) {
        if (t.type === "income" && t.date >= monthStart && t.date <= monthEnd) monthIncome += Number(t.amount);
    }

    const today = useMemo(() => parseISO(todayKey), [todayKey]);

    const allBirthdays: HomeBirthday[] = useMemo(() => {
        const list: HomeBirthday[] = [];
        for (const p of dbPatients ?? []) {
            if (!p.dataNascimento) continue;
            const dob = new Date(p.dataNascimento);
            let next = new Date(today.getFullYear(), dob.getUTCMonth(), dob.getUTCDate());
            if (next < today) next = new Date(today.getFullYear() + 1, dob.getUTCMonth(), dob.getUTCDate());
            const daysUntil = differenceInCalendarDays(next, today);
            if (daysUntil > BIRTHDAY_WINDOW_DAYS) continue;
            list.push({
                id: p.id,
                nome: p.nome,
                telefone: p.telefone,
                daysUntil,
                dayMonth: format(next, "dd/MM"),
                turningAge: next.getFullYear() - dob.getUTCFullYear(),
            });
        }
        return list.sort((a, b) => a.daysUntil - b.daysUntil);
    }, [dbPatients, today]);

    const allPending: HomePendingPayment[] = useMemo(
        () =>
            (dbAllTransactions ?? [])
                .filter((t) => t.status === "pending")
                .map((t) => {
                    const date = new Date(t.date);
                    return {
                        id: t.id,
                        type: t.type === "expense" ? ("expense" as const) : ("income" as const),
                        description: t.description,
                        patientNome: t.patientNome,
                        amount: Number(t.amount),
                        date,
                        isOverdue: startOfDay(date) < today,
                    };
                })
                .sort((a, b) => a.date.getTime() - b.date.getTime()),
        [dbAllTransactions, today]
    );

    const totalToReceive = allPending
        .filter((p) => p.type === "income")
        .reduce((acc, p) => acc + p.amount, 0);

    const allUnsigned: HomeUnsignedRecord[] = useMemo(() => {
        const names = new Map((dbPatients ?? []).map((p) => [p.id, p.nome]));
        return (dbRecords ?? [])
            .filter((r) => r.status !== "finalized" && (!workspace.isFiltered || names.has(r.patientId)))
            .map((r) => ({
                id: r.id,
                title: r.title,
                category: r.category,
                patientId: r.patientId,
                patientNome: names.get(r.patientId) ?? "Paciente",
                dateOfService: new Date(r.dateOfService),
            }))
            .sort((a, b) => a.dateOfService.getTime() - b.dateOfService.getTime());
    }, [dbRecords, dbPatients, workspace.isFiltered]);

    const placePhrase =
        workspace.active === OWN_SPACE ? "no seu consultório" : workspace.isFiltered ? `em ${workspace.label}` : undefined;
    const firstName = session?.user?.name?.split(" ")[0];

    return (
        <>
            <AppHeader
                title="Início"
                description={workspace.isFiltered ? workspace.label : "Resumo do seu consultório"}
                icon={Home}
            />

            <div className="flex flex-1 flex-col gap-4 p-4 lg:p-6">
                <WelcomeBanner
                    firstName={firstName}
                    now={now}
                    sessions={dbAppointments && myId && !workspace.isLoading ? sessions : undefined}
                    place={placePhrase}
                />

                <StatsCards
                    sessionsToday={sessionsToday}
                    sessionsWeek={sessionsWeek}
                    patientCount={dbPatients?.length ?? 0}
                    monthIncome={monthIncome}
                    incomeLabel={workspace.isFiltered ? "Receitas, todos os espaços" : "Receitas do mês"}
                    isLoading={workspace.isLoading || appointmentsQuery.isPending || patientsQuery.isPending || transactionsQuery.isPending}
                />

                <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
                    <div className="lg:col-span-2">
                        <UpcomingSessions sessions={upcoming} todayKey={todayKey} isLoading={appointmentsQuery.isPending || workspace.isLoading} />
                    </div>
                    <div className="lg:col-span-1">
                        <QuickLinks />
                    </div>
                </div>

                <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
                    <Birthdays
                        birthdays={allBirthdays.slice(0, MAX_PER_PANEL)}
                        hiddenCount={allBirthdays.length - MAX_PER_PANEL}
                        isLoading={patientsQuery.isPending || workspace.isLoading}
                    />
                    <PendingPayments
                        payments={allPending.slice(0, MAX_PER_PANEL)}
                        hiddenCount={allPending.length - MAX_PER_PANEL}
                        totalToReceive={totalToReceive}
                        allSpaces={workspace.isFiltered}
                        isLoading={transactionsQuery.isPending}
                    />
                    <UnsignedRecords
                        records={allUnsigned.slice(0, MAX_PER_PANEL)}
                        hiddenCount={allUnsigned.length - MAX_PER_PANEL}
                        isLoading={recordsQuery.isPending || patientsQuery.isPending || workspace.isLoading}
                    />
                </div>
            </div>
        </>
    );
}
