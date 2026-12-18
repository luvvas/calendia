import { useMemo, useState } from "react";
import { Loader2, Repeat, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import type { Appointment } from "../types";
import { DEFAULT_SERIES_WEEKS, MAX_SERIES_WEEKS, seriesEndingSoon, type EndingSeries } from "../lib/series";

const DISMISSED_KEY = "agenda:series-ending-dismissed:v1";
const DAY_FORMAT = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit" });

function readDismissed(): string[] {
    try {
        const parsed = JSON.parse(localStorage.getItem(DISMISSED_KEY) ?? "[]");
        return Array.isArray(parsed) ? parsed.filter((v) => typeof v === "string") : [];
    } catch {
        return [];
    }
}

function dismissKey(item: EndingSeries<Appointment>): string {
    return `${item.seriesId}:${item.last.id}`;
}

function whenLabel(daysLeft: number): string {
    if (daysLeft === 0) return "termina hoje";
    if (daysLeft === 1) return "termina amanhã";
    if (daysLeft < 7) return `termina em ${daysLeft} dias`;
    const weeks = Math.round(daysLeft / 7);
    return `termina em ${weeks} ${weeks === 1 ? "semana" : "semanas"}`;
}

interface SeriesEndingNoticeProps {
    appointments: Appointment[];
    onExtend: (last: Appointment, weeks: number) => Promise<boolean>;
}

export function SeriesEndingNotice({ appointments, onExtend }: SeriesEndingNoticeProps) {
    const [dismissed, setDismissed] = useState(readDismissed);
    const [extending, setExtending] = useState<EndingSeries<Appointment> | null>(null);

    const ending = useMemo(
        () => seriesEndingSoon(appointments, new Date()).filter((item) => !dismissed.includes(dismissKey(item))),
        [appointments, dismissed]
    );

    if (ending.length === 0 && !extending) return null;

    const dismiss = (item: EndingSeries<Appointment>) => {
        const next = [...dismissed, dismissKey(item)];
        setDismissed(next);
        try {
            localStorage.setItem(DISMISSED_KEY, JSON.stringify(next));
        } catch {
            return;
        }
    };

    return (
        <>
            {ending.length > 0 && (
                <ul className="space-y-1.5" aria-label="Séries que estão terminando">
                    {ending.map((item) => (
                        <li
                            key={item.seriesId}
                            className="flex flex-wrap items-center gap-2 rounded-lg border border-primary/20 bg-primary/5 px-3 py-2 text-sm"
                        >
                            <Repeat className="size-4 shrink-0 text-primary" />
                            <span className="min-w-0 flex-1">
                                A série de <strong className="font-medium">{item.last.patient.name}</strong>{" "}
                                {whenLabel(item.daysLeft)} ({DAY_FORMAT.format(item.last.date)}).
                            </span>
                            <Button size="sm" variant="outline" onClick={() => setExtending(item)}>
                                Estender
                            </Button>
                            <Button
                                size="icon"
                                variant="ghost"
                                className="size-7"
                                onClick={() => dismiss(item)}
                                aria-label={`Dispensar o aviso da série de ${item.last.patient.name}`}
                            >
                                <X className="size-4" />
                            </Button>
                        </li>
                    ))}
                </ul>
            )}

            <Dialog open={!!extending} onOpenChange={(open) => !open && setExtending(null)}>
                <DialogContent className="sm:max-w-sm">
                    {extending && (
                        <ExtendForm
                            item={extending}
                            onCancel={() => setExtending(null)}
                            onExtend={async (weeks) => {
                                const done = await onExtend(extending.last, weeks);
                                if (done) setExtending(null);
                            }}
                        />
                    )}
                </DialogContent>
            </Dialog>
        </>
    );
}

function ExtendForm({ item, onCancel, onExtend }: {
    item: EndingSeries<Appointment>;
    onCancel: () => void;
    onExtend: (weeks: number) => Promise<void>;
}) {
    const [weeks, setWeeks] = useState(DEFAULT_SERIES_WEEKS);
    const [saving, setSaving] = useState(false);
    const valid = Number.isInteger(weeks) && weeks >= 1 && weeks <= MAX_SERIES_WEEKS;

    return (
        <>
            <DialogHeader>
                <DialogTitle>Estender a série</DialogTitle>
                <DialogDescription>
                    Novas sessões de {item.last.patient.name} no mesmo dia da semana, das {item.last.startTime} às{" "}
                    {item.last.endTime}, a partir da semana seguinte à última.
                </DialogDescription>
            </DialogHeader>
            <div className="grid gap-2">
                <Label htmlFor="extend-weeks">Número de semanas</Label>
                <Input
                    id="extend-weeks"
                    type="number"
                    inputMode="numeric"
                    min={1}
                    max={MAX_SERIES_WEEKS}
                    value={Number.isNaN(weeks) ? "" : weeks}
                    onChange={(e) => setWeeks(e.target.valueAsNumber)}
                    disabled={saving}
                />
                {!valid && <p className="text-xs text-destructive">De 1 a {MAX_SERIES_WEEKS} semanas.</p>}
            </div>
            <DialogFooter>
                <Button variant="outline" onClick={onCancel} disabled={saving}>
                    Cancelar
                </Button>
                <Button
                    disabled={!valid || saving}
                    onClick={async () => {
                        setSaving(true);
                        await onExtend(weeks);
                        setSaving(false);
                    }}
                >
                    {saving && <Loader2 className="mr-2 size-4 animate-spin" />}
                    Estender
                </Button>
            </DialogFooter>
        </>
    );
}
