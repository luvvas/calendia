import { Trans, useTranslation } from "react-i18next";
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
import { dateFormat } from "@/i18n/format";
import type { Appointment } from "../types";
import { DEFAULT_SERIES_WEEKS, MAX_SERIES_WEEKS, seriesEndingSoon, type EndingSeries } from "../lib/series";

const DISMISSED_KEY = "agenda:series-ending-dismissed:v1";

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

function endingText(daysLeft: number) {
    if (daysLeft === 0) return { key: "seriesEnding.today", count: 0 } as const;
    if (daysLeft === 1) return { key: "seriesEnding.tomorrow", count: 1 } as const;
    if (daysLeft < 7) return { key: "seriesEnding.inDays", count: daysLeft } as const;
    return { key: "seriesEnding.inWeeks", count: Math.round(daysLeft / 7) } as const;
}

interface SeriesEndingNoticeProps {
    appointments: Appointment[];
    onExtend: (last: Appointment, weeks: number) => Promise<boolean>;
}

export function SeriesEndingNotice({ appointments, onExtend }: SeriesEndingNoticeProps) {
    const { t } = useTranslation("agendamento");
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
                <ul className="space-y-1.5" aria-label={t("seriesEnding.label")}>
                    {ending.map((item) => (
                        <li
                            key={item.seriesId}
                            className="flex flex-wrap items-center gap-2 rounded-lg border border-primary/20 bg-primary/5 px-3 py-2 text-sm"
                        >
                            <Repeat className="size-4 shrink-0 text-primary" />
                            <span className="min-w-0 flex-1">
                                <Trans
                                    t={t}
                                    i18nKey={endingText(item.daysLeft).key}
                                    count={endingText(item.daysLeft).count}
                                    values={{
                                        name: item.last.patient.name,
                                        date: dateFormat({ day: "2-digit", month: "2-digit" }).format(item.last.date),
                                    }}
                                    components={{ strong: <strong className="font-medium" /> }}
                                />
                            </span>
                            <Button size="sm" variant="outline" onClick={() => setExtending(item)}>
                                {t("seriesEnding.extend")}
                            </Button>
                            <Button
                                size="icon"
                                variant="ghost"
                                className="size-7"
                                onClick={() => dismiss(item)}
                                aria-label={t("seriesEnding.dismiss", { name: item.last.patient.name })}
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
    const { t } = useTranslation("agendamento");
    const [weeks, setWeeks] = useState(DEFAULT_SERIES_WEEKS);
    const [saving, setSaving] = useState(false);
    const valid = Number.isInteger(weeks) && weeks >= 1 && weeks <= MAX_SERIES_WEEKS;

    return (
        <>
            <DialogHeader>
                <DialogTitle>{t("seriesEnding.extendTitle")}</DialogTitle>
                <DialogDescription>
                    {t("seriesEnding.extendDescription", {
                        name: item.last.patient.name,
                        start: item.last.startTime,
                        end: item.last.endTime,
                    })}
                </DialogDescription>
            </DialogHeader>
            <div className="grid gap-2">
                <Label htmlFor="extend-weeks">{t("repeat.weeks")}</Label>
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
                {!valid && <p className="text-xs text-destructive">{t("seriesEnding.weeksRange", { max: MAX_SERIES_WEEKS })}</p>}
            </div>
            <DialogFooter>
                <Button variant="outline" onClick={onCancel} disabled={saving}>
                    {t("actions.cancel")}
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
                    {t("seriesEnding.extend")}
                </Button>
            </DialogFooter>
        </>
    );
}
