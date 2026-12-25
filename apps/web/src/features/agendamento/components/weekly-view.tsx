import { useTranslation } from "react-i18next";
import { useMemo, useRef, useState, type ReactNode } from "react";
import {
    DndContext,
    DragOverlay,
    MouseSensor,
    TouchSensor,
    useDraggable,
    useDroppable,
    useSensor,
    useSensors,
    type DragEndEvent,
    type DragStartEvent,
} from "@dnd-kit/core";
import type { Appointment } from "../types";
import type { HiddenCardFields } from "../lib/card-fields";
import { dayKey, getMonday, formatMonthShort, isSameDay, WEEKDAY_KEYS } from "../lib/dates";
import { cn } from "@/lib/utils";
import { AppointmentCard } from "./appointment-card";

interface WeeklyViewProps {
    appointments: Appointment[];
    selectedDate: Date;
    onDayClick: (date: Date) => void;
    onMove?: (appointment: Appointment, date: Date) => void;
    hiddenFields: HiddenCardFields;
}

const CLICK_AFTER_DRAG_MS = 300;

function DraggableCard({ appointment, hiddenFields }: { appointment: Appointment; hiddenFields: HiddenCardFields }) {
    const canMove = appointment.isMine && appointment.status !== "faltou";
    const { setNodeRef, listeners, isDragging } = useDraggable({
        id: appointment.id,
        disabled: !canMove,
    });
    return (
        <div
            ref={setNodeRef}
            {...listeners}
            className={cn(canMove && "touch-manipulation", isDragging && "opacity-40")}
        >
            <AppointmentCard appointment={appointment} hiddenFields={hiddenFields} />
        </div>
    );
}

function DayColumn({ id, date, className, onClick, children }: {
    id: string;
    date: Date;
    className: string;
    onClick: (e: React.MouseEvent) => void;
    children: ReactNode;
}) {
    const { setNodeRef, isOver } = useDroppable({ id, data: { date } });
    return (
        <div
            ref={setNodeRef}
            data-day={id}
            className={cn(className, isOver && "bg-primary/5 ring-2 ring-inset ring-primary/40")}
            onClick={onClick}
        >
            {children}
        </div>
    );
}

function formatDayNumber(date: Date): string {
    return date.getDate().toString().padStart(2, "0");
}

export function WeeklyView({ appointments, selectedDate, onDayClick, onMove, hiddenFields }: WeeklyViewProps) {
    const { t } = useTranslation("agendamento");
    const [dragging, setDragging] = useState<Appointment | null>(null);
    const lastDragEnd = useRef(0);
    const sensors = useSensors(
        useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
        useSensor(TouchSensor, { activationConstraint: { delay: 300, tolerance: 8 } })
    );

    const handleDragStart = ({ active }: DragStartEvent) => {
        setDragging(appointments.find((a) => a.id === active.id) ?? null);
    };

    const handleDragEnd = ({ active, over }: DragEndEvent) => {
        lastDragEnd.current = Date.now();
        setDragging(null);
        const appointment = appointments.find((a) => a.id === active.id);
        const target = over?.data.current?.date as Date | undefined;
        if (!appointment || !target || !onMove) return;
        if (isSameDay(new Date(appointment.date), target)) return;
        onMove(appointment, target);
    };

    const swallowClickAfterDrag = (e: React.MouseEvent) => {
        if (Date.now() - lastDragEnd.current < CLICK_AFTER_DRAG_MS) e.stopPropagation();
    };

    const monday = useMemo(() => getMonday(selectedDate), [selectedDate]);
    const today = useMemo(() => {
        const d = new Date();
        d.setHours(0, 0, 0, 0);
        return d;
    }, []);

    const weekDays = useMemo(() => {
        return Array.from({ length: 7 }, (_, i) => {
            const day = new Date(monday);
            day.setDate(monday.getDate() + i);
            return day;
        });
    }, [monday]);

    const groupedAppointments = useMemo(() => {
        const map = new Map<string, Appointment[]>();
        for (const day of weekDays) {
            const key = dayKey(day);
            map.set(key, []);
        }
        for (const apt of appointments) {
            const key = dayKey(new Date(apt.date));
            if (map.has(key)) {
                map.get(key)!.push(apt);
            }
        }
        for (const [, apts] of map) {
            apts.sort((a, b) => a.startTime.localeCompare(b.startTime));
        }
        return map;
    }, [appointments, weekDays]);

    return (
        <DndContext
            sensors={sensors}
            onDragStart={handleDragStart}
            onDragEnd={handleDragEnd}
            onDragCancel={() => setDragging(null)}
            accessibility={{
                screenReaderInstructions: {
                    draggable: t("calendar.dragHint"),
                },
            }}
        >
        <div className="flex-1 min-h-0 overflow-y-auto" onClickCapture={swallowClickAfterDrag}>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 xl:grid-cols-7 min-h-full">
                {weekDays.map((day, i) => {
                    const key = dayKey(day);
                    const dayAppointments = groupedAppointments.get(key) || [];
                    const isToday = isSameDay(day, today);
                    const isWeekend = i >= 5;

                    const dividerClasses = [
                        "border-b lg:border-b-0 sm:border-r",
                        i % 2 === 1 && "sm:max-lg:border-r-0",
                        i === 4 && "lg:max-xl:border-r-0",
                        i === 6 && "xl:border-r-0",
                    ]
                        .filter(Boolean)
                        .join(" ");

                    return (
                        <DayColumn
                            key={key}
                            id={key}
                            date={day}
                            className={`flex flex-col bg-card transition-colors cursor-pointer ${dividerClasses} ${isWeekend ? "hidden xl:flex" : ""
                                }`}
                            onClick={(e) => {
                                const target = e.target as HTMLElement;
                                if (!target.closest("[data-appointment-id]")) {
                                    onDayClick(day);
                                }
                            }}
                        >
                            <div
                                className={`sticky top-0 z-10 flex items-center gap-2 border-b px-3 py-2 backdrop-blur-sm ${isToday
                                    ? "bg-primary/5 border-b-primary/30"
                                    : "bg-card/95"
                                    }`}
                            >
                                <div
                                    className={`flex size-9 items-center justify-center rounded-full text-sm font-semibold transition-colors ${isToday
                                        ? "bg-primary text-primary-foreground"
                                        : "text-foreground"
                                        }`}
                                >
                                    {formatDayNumber(day)}
                                </div>
                                <div className="min-w-0">
                                    <p
                                        className={`text-xs font-medium ${isToday ? "text-primary" : "text-foreground"
                                            }`}
                                    >
                                        <span className="hidden sm:inline">
                                            {t(`weekdays.long.${WEEKDAY_KEYS[i]}`)}
                                        </span>
                                        <span className="sm:hidden">{t(`weekdays.short.${WEEKDAY_KEYS[i]}`)}</span>
                                    </p>
                                    <p className="text-[10px] text-muted-foreground capitalize">
                                        {formatMonthShort(day)}
                                    </p>
                                </div>
                                {dayAppointments.length > 0 && (
                                    <span className="ml-auto flex size-5 items-center justify-center rounded-full bg-primary/10 text-[10px] font-medium text-primary">
                                        {dayAppointments.length}
                                    </span>
                                )}
                            </div>

                            <div className="flex-1 flex flex-col gap-2 p-2 min-h-[120px]">
                                {dayAppointments.length > 0 ? (
                                    dayAppointments.map((apt) =>
                                        onMove ? (
                                            <DraggableCard key={apt.id} appointment={apt} hiddenFields={hiddenFields} />
                                        ) : (
                                            <AppointmentCard key={apt.id} appointment={apt} hiddenFields={hiddenFields} />
                                        )
                                    )
                                ) : (
                                    <div className="flex-1 flex items-center justify-center">
                                        <p className="text-xs text-muted-foreground/40 select-none">
                                            {t("calendar.noSessions")}
                                        </p>
                                    </div>
                                )}
                            </div>
                        </DayColumn>
                    );
                })}
            </div>
        </div>
        <DragOverlay dropAnimation={null}>
            {dragging && (
                <div className="w-56 rotate-1 cursor-grabbing">
                    <AppointmentCard appointment={dragging} hiddenFields={hiddenFields} />
                </div>
            )}
        </DragOverlay>
        </DndContext>
    );
}
