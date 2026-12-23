import { Trans, useTranslation } from "react-i18next";
import { Ban, DoorOpen, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import type { SlotCheck } from "../hooks/use-slot-availability";

interface RoomWarningProps {
    check: SlotCheck;
    startTime: string;
    roomBlocked: boolean;
    showError: boolean;
    disabled: boolean;
    onPickRoom: (roomId: string) => void;
}

export function RoomWarning({ check, startTime, roomBlocked, showError, disabled, onPickRoom }: RoomWarningProps) {
    const { t } = useTranslation("agendamento");
    const noFreeRoom = check.freeRooms?.length === 0;
    return (
        <div
            role={roomBlocked ? "alert" : undefined}
            className={cn(
                "space-y-2 rounded-lg border p-3",
                roomBlocked || showError || noFreeRoom ? "border-destructive/50 bg-destructive/5" : "bg-muted/40"
            )}
        >
            {roomBlocked ? (
                <div className="flex gap-2 text-xs">
                    <Ban className="mt-0.5 size-4 shrink-0 text-destructive" />
                    <div className="space-y-1">
                        <p>
                            <Trans
                                t={t}
                                i18nKey="warnings.roomTaken"
                                values={{ time: startTime }}
                                components={{ strong: <strong /> }}
                            />
                        </p>
                        {check.roomConflicts.map((c) => (
                            <p key={c.id} className="text-muted-foreground">
                                {c.isOwn
                                    ? t("warnings.roomTakenByYou", { start: c.startTime, end: c.endTime })
                                    : t("warnings.roomTakenBy", {
                                          start: c.startTime,
                                          end: c.endTime,
                                          name: c.psychologistName,
                                      })}
                            </p>
                        ))}
                    </div>
                </div>
            ) : noFreeRoom ? (
                <p className="flex gap-2 text-xs">
                    <Ban className="mt-0.5 size-4 shrink-0 text-destructive" />
                    <span>
                        <Trans
                            t={t}
                            i18nKey="warnings.allRoomsTaken"
                            values={{ time: startTime }}
                            components={{ strong: <strong /> }}
                        />
                    </span>
                </p>
            ) : (
                <p className="flex items-center gap-2 text-xs">
                    <DoorOpen className="size-4 shrink-0 text-muted-foreground" />
                    {t("warnings.pickRoom")}
                </p>
            )}
            {check.freeRooms && check.freeRooms.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-xs text-muted-foreground">
                        {roomBlocked
                            ? t("warnings.otherFreeRooms", { time: startTime })
                            : t("warnings.freeRooms", { time: startTime })}
                    </span>
                    {check.freeRooms.map((room) => (
                        <Button
                            key={room.id}
                            type="button"
                            size="sm"
                            variant="outline"
                            className="h-7 px-2 text-xs"
                            disabled={disabled}
                            onClick={() => onPickRoom(room.id)}
                        >
                            {room.name}
                        </Button>
                    ))}
                </div>
            )}
            {showError && (
                <p className="text-xs text-destructive">
                    {roomBlocked
                        ? t("warnings.roomBlockedError")
                        : t("warnings.roomRequiredError")}
                </p>
            )}
        </div>
    );
}

interface ScheduleWarningProps {
    check: SlotCheck;
    startTime: string;
    confirmed: boolean;
    showError: boolean;
    disabled: boolean;
    onConfirmedChange: (confirmed: boolean) => void;
}

export function ScheduleWarning({
    check,
    startTime,
    confirmed,
    showError,
    disabled,
    onConfirmedChange,
}: ScheduleWarningProps) {
    const { t } = useTranslation("agendamento");
    return (
        <div
            role="alert"
            className={cn(
                "space-y-2 rounded-lg border p-3 text-sm",
                showError ? "border-destructive/50 bg-destructive/5" : "border-amber-500/40 bg-amber-500/10"
            )}
        >
            <div className="flex gap-2">
                <TriangleAlert className="mt-0.5 size-4 shrink-0 text-amber-600" />
                <div className="space-y-1 text-xs">
                    {check.conflicts.length > 0 && (
                        <>
                            <p>
                                <Trans
                                    t={t}
                                    i18nKey="warnings.slotTaken"
                                    values={{ time: startTime }}
                                    components={{ strong: <strong /> }}
                                />
                            </p>
                            {check.conflicts.map((c) => (
                                <p key={c.id} className="text-muted-foreground">
                                    {c.patientName
                                        ? t("warnings.conflictWith", {
                                              start: c.startTime,
                                              end: c.endTime,
                                              name: c.patientName,
                                          })
                                        : t("warnings.conflict", { start: c.startTime, end: c.endTime })}
                                </p>
                            ))}
                        </>
                    )}
                    {check.outsideSchedule && <p>{t("warnings.outsideSchedule")}</p>}
                </div>
            </div>
            <label className="flex items-center gap-2 text-xs font-medium">
                <Switch checked={confirmed} onCheckedChange={onConfirmedChange} disabled={disabled} />
                {t("actions.scheduleAnyway")}
            </label>
            {showError && (
                <p className="text-xs text-destructive">{t("warnings.confirmError")}</p>
            )}
        </div>
    );
}
