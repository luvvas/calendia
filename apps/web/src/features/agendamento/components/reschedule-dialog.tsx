import { useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { DatePicker } from "@/components/date-picker";
import { TimeInput, TIME_24H_REGEX } from "@/components/time-input";
import { trpc } from "@/lib/trpc";
import type { Appointment } from "../types";
import { startOfDay } from "../lib/dates";
import type { TargetSlot } from "../hooks/use-appointment-actions";
import { FreeSlotsPicker } from "./free-slots-picker";

const CURRENT_FORMAT = new Intl.DateTimeFormat("pt-BR", { weekday: "short", day: "2-digit", month: "2-digit" });

interface RescheduleDialogProps {
    appointment: Appointment | null;
    onClose: () => void;
    onConfirm: (appointment: Appointment, target: TargetSlot) => Promise<boolean>;
}

export function RescheduleDialog({ appointment, onClose, onConfirm }: RescheduleDialogProps) {
    return (
        <Dialog open={!!appointment} onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="sm:max-w-md">
                {appointment && (
                    <RescheduleForm key={appointment.id} appointment={appointment} onClose={onClose} onConfirm={onConfirm} />
                )}
            </DialogContent>
        </Dialog>
    );
}

function RescheduleForm({ appointment, onClose, onConfirm }: RescheduleDialogProps & { appointment: Appointment }) {
    const [date, setDate] = useState<Date | undefined>(() => startOfDay(new Date(appointment.date)));
    const [startTime, setStartTime] = useState(appointment.startTime);
    const [endTime, setEndTime] = useState(appointment.endTime);
    const [saving, setSaving] = useState(false);

    const { data: free } = trpc.appointment.freeSlots.useQuery(
        {
            date: date!,
            excludeId: appointment.id,
            roomId: appointment.roomId ?? null,
            clinicId: appointment.clinicId ?? null,
        },
        { enabled: !!date }
    );

    const valid =
        !!date && TIME_24H_REGEX.test(startTime) && TIME_24H_REGEX.test(endTime) && startTime < endTime;

    const submit = async () => {
        if (!valid) return;
        setSaving(true);
        const moved = await onConfirm(appointment, { date: date!, startTime, endTime });
        setSaving(false);
        if (moved) onClose();
    };

    return (
        <>
            <DialogHeader>
                <DialogTitle>Remarcar sessão</DialogTitle>
                <DialogDescription>
                    {appointment.patient.name}: está marcada para {CURRENT_FORMAT.format(new Date(appointment.date))}, às{" "}
                    {appointment.startTime}.
                </DialogDescription>
            </DialogHeader>
            <div className="grid gap-3">
                <div className="grid gap-2">
                    <Label htmlFor="reschedule-date">Nova data</Label>
                    <DatePicker id="reschedule-date" date={date} setDate={setDate} disabled={saving} />
                </div>
                <div className="grid grid-cols-2 gap-3">
                    <div className="grid gap-2">
                        <Label htmlFor="reschedule-start">Início</Label>
                        <TimeInput id="reschedule-start" value={startTime} onChange={setStartTime} disabled={saving} />
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="reschedule-end">Fim</Label>
                        <TimeInput id="reschedule-end" value={endTime} onChange={setEndTime} disabled={saving} />
                    </div>
                </div>
                {free && (
                    <FreeSlotsPicker
                        free={free}
                        inClinic={!!appointment.clinicId}
                        hasSelectedRoom={!!appointment.roomId}
                        startTime={startTime}
                        endTime={endTime}
                        disabled={saving}
                        onPick={(slot) => {
                            setStartTime(slot.start);
                            setEndTime(slot.end);
                        }}
                    />
                )}
                {!valid && date && (
                    <p className="text-xs text-destructive">Use HH:MM e um fim depois do início.</p>
                )}
            </div>
            <DialogFooter>
                <Button variant="outline" onClick={onClose} disabled={saving}>
                    Cancelar
                </Button>
                <Button onClick={submit} disabled={!valid || saving} id="btn-reschedule-confirm">
                    {saving && <Loader2 className="mr-2 size-4 animate-spin" />}
                    Remarcar
                </Button>
            </DialogFooter>
        </>
    );
}
