import { useTranslation } from "react-i18next";
import { Clock } from "lucide-react";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import type { FreeSlot, FreeSlots } from "../hooks/use-slot-availability";

interface FreeSlotsPickerProps {
    free: FreeSlots;
    inClinic: boolean;
    hasSelectedRoom: boolean;
    startTime: string;
    endTime: string;
    disabled: boolean;
    onPick: (slot: FreeSlot) => void;
}

function pickerLabelKey(inClinic: boolean, hasSelectedRoom: boolean) {
    if (!inClinic) return "freeSlots.mine";
    return hasSelectedRoom ? "freeSlots.withRoom" : "freeSlots.anyRoom";
}

export function FreeSlotsPicker({
    free,
    inClinic,
    hasSelectedRoom,
    startTime,
    endTime,
    disabled,
    onPick,
}: FreeSlotsPickerProps) {
    const { t } = useTranslation("agendamento");
    return (
        <div className="grid gap-2">
            <Label className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Clock className="size-3.5" />
                {t(pickerLabelKey(inClinic, hasSelectedRoom))}
            </Label>
            {!free.configured ? (
                <p className="text-xs text-muted-foreground">
                    {t("freeSlots.notConfigured")}
                </p>
            ) : free.slots.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                    {inClinic
                        ? t("freeSlots.noneInClinic")
                        : t("freeSlots.none")}
                </p>
            ) : (
                <div className="flex flex-wrap gap-1.5">
                    {free.slots.map((slot) => {
                        const selected = slot.start === startTime && slot.end === endTime;
                        return (
                            <button
                                key={slot.start}
                                type="button"
                                disabled={disabled}
                                onClick={() => onPick(slot)}
                                aria-pressed={selected}
                                title={
                                    inClinic && slot.rooms.length > 0
                                        ? t("freeSlots.rooms", { rooms: slot.rooms.map((r) => r.name).join(", ") })
                                        : undefined
                                }
                                className={cn(
                                    "rounded-md border px-2 py-1 text-xs font-medium tabular-nums transition-colors",
                                    selected
                                        ? "border-primary bg-primary text-primary-foreground"
                                        : "hover:border-primary hover:text-primary"
                                )}
                            >
                                {slot.start}
                            </button>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
