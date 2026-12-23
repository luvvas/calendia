import { useMemo } from "react";
import { BooksAndTea } from "@/components/brand/office-objects";
import { ShowAllButton } from "@/features/espacos/show-all-button";
import { useWorkspace } from "@/features/espacos/use-workspace";
import { Separator } from "@/components/ui/separator";
import type { Appointment } from "../types";
import { FULL_DAY_LABEL_FORMAT, isSameDay } from "../lib/dates";
import { AppointmentCard } from "./appointment-card";

interface DailyListViewProps {
    appointments: Appointment[];
    selectedDate: Date;
}

export function DailyView({
    appointments,
    selectedDate,
}: DailyListViewProps) {
    const { isFiltered, label } = useWorkspace();
    const dayAppointments = useMemo(() => {
        return appointments
            .filter((a) => isSameDay(new Date(a.date), selectedDate))
            .sort((a, b) => a.startTime.localeCompare(b.startTime));
    }, [appointments, selectedDate]);

    const formattedDate = FULL_DAY_LABEL_FORMAT.format(selectedDate);

    return (
        <div className="flex flex-col flex-1 min-h-0 gap-4">
            <div className="flex items-center justify-between">
                <div>
                    <h3 className="text-sm font-medium capitalize">{formattedDate}</h3>
                    <p className="text-xs text-muted-foreground">
                        {dayAppointments.length}{" "}
                        {dayAppointments.length === 1 ? "sessão agendada" : "sessões agendadas"}
                    </p>
                </div>
            </div>

            <Separator />

            <div className="flex-1 min-h-0 overflow-y-auto">
                {dayAppointments.length > 0 ? (
                    <div className="flex flex-col gap-2 p-1.5">
                        {dayAppointments.map((apt) => (
                            <AppointmentCard key={apt.id} appointment={apt} />
                        ))}
                    </div>
                ) : (
                    <div className="flex flex-col items-center justify-center py-12 text-center">
                        <div data-slot="illustration" className="mb-4 in-data-[no-illustrations]:hidden">
                            <BooksAndTea className="h-24" />
                        </div>
                        <p className="text-sm text-muted-foreground">
                            {isFiltered
                                ? `Nenhuma sessão em ${label} neste dia.`
                                : "Nenhuma sessão agendada para este dia."}
                        </p>
                        <p className="text-xs text-muted-foreground/70 mt-1">
                            Clique em "Novo Agendamento" para adicionar.
                        </p>
                        {isFiltered && <ShowAllButton />}
                    </div>
                )}
            </div>
        </div>
    );
}
