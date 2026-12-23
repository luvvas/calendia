import { lazy, Suspense, useCallback, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { CalendarDays, Loader2, Plus } from "lucide-react";
import { AppHeader } from "@/components/layout/app-header";
import { AppSheet } from "@/components/layout/app-sheet";
import { Button } from "@/components/ui/button";
import { trpc } from "@/lib/trpc";
import { useSession } from "@/lib/auth-client";
import type { AppointmentFormValues } from "./appointment-schema";
import type { Appointment } from "./types";
import { toAppointment, toFormInitialData } from "./mappers";
import { StatsCards } from "./components/stats-cards";
import { CalendarDashboard } from "./components/calendar-dashboard";
import { GoogleCalendarActions } from "./components/google-calendar-actions";
import { useAppointmentActions } from "./hooks/use-appointment-actions";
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
    const [rescheduling, setRescheduling] = useState<Appointment | null>(null);

    const { data: session } = useSession();
    const myId = session?.user?.id;
    const { data: dbAppointments, isPending: isLoadingAppointments } = trpc.appointment.list.useQuery();
    const reservedLabel = t("page.reserved");
    const appointments = useMemo(
        () => (dbAppointments ?? []).map((row) => toAppointment(row, myId, reservedLabel)),
        [dbAppointments, myId, reservedLabel]
    );
    const actions = useAppointmentActions(appointments);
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
                <SeriesEndingNotice appointments={myAppointments} onExtend={actions.extendSeries} />

                <StatsCards
                    appointments={myAppointments}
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

            <RescheduleDialog
                appointment={rescheduling}
                onClose={() => setRescheduling(null)}
                onConfirm={actions.move}
            />

            {actions.dialogs}
        </>
    );
}
