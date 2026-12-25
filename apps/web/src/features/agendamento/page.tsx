import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { CalendarDays, Loader2, Plus } from "lucide-react";
import { AppHeader } from "@/components/layout/app-header";
import { AppSheet } from "@/components/layout/app-sheet";
import { Button } from "@/components/ui/button";
import { trpc } from "@/lib/trpc";
import { useSession } from "@/lib/auth-client";
import { useFeatureFlag } from "@/lib/feature-flags";
import type { AppointmentFormValues } from "./appointment-schema";
import { monthPeriod, isSameDay, startOfDay } from "./lib/dates";
import { addDays, SERIES_ENDING_DAYS } from "./lib/series";
import { CARD_STATUSES, STATUS_FROM_API, type Appointment } from "./types";
import { toAppointment, toFormInitialData } from "./mappers";
import { StatsCards } from "./components/stats-cards";
import { CalendarDashboard } from "./components/calendar-dashboard";
import { GoogleCalendarActions } from "./components/google-calendar-actions";
import { useAppointmentActions } from "./hooks/use-appointment-actions";
import { MissedDialog } from "./components/missed-dialog";
import { RescheduleDialog } from "./components/reschedule-dialog";
import { SeriesEndingNotice } from "./components/series-ending-notice";
import { useCalendarNavigation } from "./hooks/use-calendar-navigation";
import { useOnlyMineFilter } from "./hooks/use-only-mine-filter";

const NewAppointmentForm = lazy(() =>
    import("./components/appointment-form").then((m) => ({ default: m.NewAppointmentForm }))
);

function sheetTitleKey(editing: Appointment | null, readOnly: boolean) {
    if (!editing) return "page.new";
    return readOnly ? "page.view" : "page.edit";
}

export function AgendamentoPage() {
    const { t } = useTranslation("agendamento");
    const calendar = useCalendarNavigation();
    const [onlyMine, setOnlyMine] = useOnlyMineFilter();
    const [isSheetOpen, setSheetOpen] = useState(false);
    const [editingAppointment, setEditingAppointment] = useState<Appointment | null>(null);
    const [pendingCreationDate, setPendingCreationDate] = useState<Date | null>(null);
    const [missed, setMissed] = useState<Appointment | null>(null);
    const paymentsEnabled = useFeatureFlag("pagamentos");
    const [rescheduling, setRescheduling] = useState<Appointment | null>(null);

    const { data: session } = useSession();
    const myId = session?.user?.id;
    const today = startOfDay(new Date());
    const {
        data: dbAppointments,
        isPending,
        isError,
        refetch,
    } = trpc.appointment.list.useQuery(monthPeriod(calendar.selectedDate));
    const { data: dbCurrentMonth } = trpc.appointment.list.useQuery(monthPeriod(today));
    const { data: dbEndingSeries } = trpc.appointment.endingSeries.useQuery({
        from: today,
        to: addDays(today, SERIES_ENDING_DAYS + 1),
    });
    const utils = trpc.useUtils();
    const { selectedDate } = calendar;
    useEffect(() => {
        if (isPending) return;
        for (const offset of [-1, 1]) {
            const neighbor = new Date(selectedDate.getFullYear(), selectedDate.getMonth() + offset, 1);
            void utils.appointment.list.prefetch(monthPeriod(neighbor));
        }
    }, [isPending, selectedDate, utils]);
    const isLoadingAppointments = !dbAppointments || !dbCurrentMonth;
    const reservedLabel = t("page.reserved");
    const appointments = useMemo(
        () => (dbAppointments ?? []).map((row) => toAppointment(row, myId, reservedLabel)),
        [dbAppointments, myId, reservedLabel]
    );
    const endingSeries = useMemo(
        () => (dbEndingSeries ?? []).map((row) => toAppointment(row, myId, reservedLabel)),
        [dbEndingSeries, myId, reservedLabel]
    );
    const sessionsToday = (dbCurrentMonth ?? []).filter(
        (row) => row.isOwn && STATUS_FROM_API[row.status] !== "cancelado" && isSameDay(row.date, today)
    ).length;
    const actions = useAppointmentActions();
    const myAppointments = useMemo(() => appointments.filter((a) => a.isMine), [appointments]);
    const hasOthersAppointments = myAppointments.length < appointments.length;
    const calendarAppointments = onlyMine && myId ? myAppointments : appointments;
    const isReadOnly = !!editingAppointment && !!myId && !editingAppointment.isMine;

    const closeSheet = () => {
        setSheetOpen(false);
        setEditingAppointment(null);
        setPendingCreationDate(null);
    };

    const openNewAppointment = (date: Date | null) => {
        setEditingAppointment(null);
        setPendingCreationDate(date);
        setSheetOpen(true);
    };

    const handleSaveAppointment = async (values: AppointmentFormValues) => {
        if (await actions.save(values, editingAppointment)) {
            setSheetOpen(false);
            setEditingAppointment(null);
        }
    };

    const handleDeleteAppointment = async () => {
        if (!editingAppointment) return;
        if (await actions.remove(editingAppointment)) {
            setSheetOpen(false);
            setEditingAppointment(null);
        }
    };

    const handleMove = (appointment: Appointment, date: Date) => {
        void actions.move(appointment, { date, startTime: appointment.startTime, endTime: appointment.endTime });
    };

    const handleCalendarClick = (e: React.MouseEvent) => {
        const reschedule = (e.target as HTMLElement).closest("[data-reschedule-id]");
        if (reschedule) {
            const id = reschedule.getAttribute("data-reschedule-id");
            setRescheduling(appointments.find((a) => a.id === id) ?? null);
            return;
        }
        const card = (e.target as HTMLElement).closest("[data-appointment-id]");
        if (!card) return;
        const id = card.getAttribute("data-appointment-id");
        const appointment = appointments.find((a) => a.id === id);
        const outcomeButton = (e.target as HTMLElement).closest("[data-outcome]");
        const outcome = CARD_STATUSES.find((option) => option === outcomeButton?.getAttribute("data-outcome"));
        if (appointment && outcome) {
            if (outcome === "faltou" && paymentsEnabled) setMissed(appointment);
            else void actions.setOutcome(appointment, outcome);
            return;
        }
        if (appointment) {
            setEditingAppointment(appointment);
            setSheetOpen(true);
        }
    };

    const handleDayClick = useCallback((date: Date) => {
        setPendingCreationDate(date);
        setEditingAppointment(null);
        setSheetOpen(true);
    }, []);

    const formInitialData = editingAppointment
        ? toFormInitialData(editingAppointment)
        : pendingCreationDate
            ? { date: pendingCreationDate }
            : undefined;

    return (
        <>
            <AppHeader
                title={t("page.title")}
                description={t("page.description")}
                icon={CalendarDays}
                actions={
                    <>
                        <GoogleCalendarActions />
                        <Button
                            size="sm"
                            onClick={() => openNewAppointment(null)}
                            className="gap-1.5"
                            id="btn-new-appointment"
                        >
                            <Plus className="size-4" />
                            {t("page.new")}
                        </Button>
                    </>
                }
            />

            <div className="flex flex-col flex-1 min-h-0 gap-4 p-4 lg:p-6 overflow-hidden" onClick={handleCalendarClick}>
                <SeriesEndingNotice appointments={endingSeries} onExtend={actions.extendSeries} />

                <StatsCards
                    appointments={myAppointments}
                    todayCount={sessionsToday}
                    selectedDate={calendar.selectedDate}
                    isLoading={isLoadingAppointments}
                />

                <CalendarDashboard
                    view={calendar.view}
                    onViewChange={calendar.setView}
                    selectedDate={calendar.selectedDate}
                    onDateChange={calendar.setSelectedDate}
                    dateLabel={calendar.dateLabel}
                    onNavigate={calendar.navigate}
                    onGoToToday={calendar.goToToday}
                    appointments={calendarAppointments}
                    isLoading={isPending}
                    onRetry={isError && !dbAppointments ? () => void refetch() : undefined}
                    onDayClick={handleDayClick}
                    onMove={handleMove}
                    showOwnershipFilter={hasOthersAppointments || onlyMine}
                    onlyMine={onlyMine}
                    onOnlyMineChange={setOnlyMine}
                />
            </div>

            <AppSheet
                open={isSheetOpen}
                onOpenChange={(open) => (open ? setSheetOpen(true) : closeSheet())}
                title={t(sheetTitleKey(editingAppointment, isReadOnly))}
            >
                <Suspense
                    fallback={
                        <div className="flex justify-center py-12">
                            <Loader2 className="size-6 animate-spin text-muted-foreground" />
                        </div>
                    }
                >
                    <NewAppointmentForm
                        key={editingAppointment ? editingAppointment.id : "new"}
                        onSave={handleSaveAppointment}
                        onCancel={closeSheet}
                        onDelete={editingAppointment && !isReadOnly ? handleDeleteAppointment : undefined}
                        readOnly={isReadOnly}
                        initialData={formInitialData}
                    />
                </Suspense>
            </AppSheet>

            <MissedDialog
                appointment={missed}
                onClose={() => setMissed(null)}
                onConfirm={(appointment, chargeMissed) => void actions.setOutcome(appointment, "faltou", chargeMissed)}
            />

            <RescheduleDialog
                appointment={rescheduling}
                onClose={() => setRescheduling(null)}
                onConfirm={actions.move}
            />

            {actions.dialogs}
        </>
    );
}
