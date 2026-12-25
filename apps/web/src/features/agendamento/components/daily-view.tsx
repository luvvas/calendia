import { useTranslation } from "react-i18next";
import { useMemo } from "react";
import { BooksAndTea } from "@/components/brand/office-objects";
import { Separator } from "@/components/ui/separator";
import type { Appointment } from "../types";
import type { HiddenCardFields } from "../lib/card-fields";
import { formatFullDay, isSameDay } from "../lib/dates";
import { AppointmentCard } from "./appointment-card";

interface DailyListViewProps {
    appointments: Appointment[];
    selectedDate: Date;
    hiddenFields: HiddenCardFields;
}

export function DailyView({
    appointments,
    selectedDate,
    hiddenFields,
}: DailyListViewProps) {
    const { t } = useTranslation("agendamento");
    const dayAppointments = useMemo(() => {
        return appointments
            .filter((a) => isSameDay(new Date(a.date), selectedDate))
            .sort((a, b) => a.startTime.localeCompare(b.startTime));
    }, [appointments, selectedDate]);

    const formattedDate = formatFullDay(selectedDate);

    return (
        <div className="flex flex-col flex-1 min-h-0 gap-4">
            <div className="flex items-center justify-between">
                <div>
                    <h3 className="text-sm font-medium capitalize">{formattedDate}</h3>
                    <p className="text-xs text-muted-foreground">
                        {t("calendar.scheduled", { count: dayAppointments.length })}
                    </p>
                </div>
            </div>

            <Separator />

            <div className="flex-1 min-h-0 overflow-y-auto">
                {dayAppointments.length > 0 ? (
                    <div className="flex flex-col gap-2 p-1.5">
                        {dayAppointments.map((apt) => (
                            <AppointmentCard key={apt.id} appointment={apt} hiddenFields={hiddenFields} />
                        ))}
                    </div>
                ) : (
                    <div className="flex flex-col items-center justify-center py-12 text-center">
                        <div data-slot="illustration" className="mb-4 in-data-[no-illustrations]:hidden">
                            <BooksAndTea className="h-24" />
                        </div>
                        <p className="text-sm text-muted-foreground">
                            {t("calendar.emptyDay")}
                        </p>
                        <p className="text-xs text-muted-foreground/70 mt-1">
                            {t("calendar.emptyDayHint")}
                        </p>
                    </div>
                )}
            </div>
        </div>
    );
}
