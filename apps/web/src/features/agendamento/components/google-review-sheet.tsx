import { useTranslation } from "react-i18next";
import { useState } from "react";
import { AppSheet, AppSheetFooter } from "@/components/layout/app-sheet";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectSeparator,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { trpc, type RouterInputs, type RouterOutputs } from "@/lib/trpc";
import { formatWeekdayDate } from "../lib/dates";
import { useResolveGoogleEvents } from "../hooks/use-appointment-mutations";

type GoogleSyncResult = RouterOutputs["appointment"]["syncGoogle"];
type PendingEvent = GoogleSyncResult["pending"][number];
type Decision = RouterInputs["appointment"]["resolveGoogleEvents"]["decisions"][number];

const LATER = "__later";
const IGNORE = "__ignore";
const NEW_PATIENT = "__new";

interface Choice {
    value: string;
    newName: string;
}

interface GoogleReviewSheetProps {
    pending: PendingEvent[];
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onResolved: (result: GoogleSyncResult) => void;
}

function initialChoices(pending: PendingEvent[]): Record<string, Choice> {
    return Object.fromEntries(
        pending.map((p) => [p.key, { value: p.suggestedPatientId ?? LATER, newName: p.title }])
    );
}

function whenLabel(event: PendingEvent): string {
    return `${formatWeekdayDate(event.firstStart)} · ${event.startTime}–${event.endTime}`;
}

export function GoogleReviewSheet({ pending, open, onOpenChange, onResolved }: GoogleReviewSheetProps) {
    const { t } = useTranslation(["agendamento", "common"]);
    const { data: patients } = trpc.patient.list.useQuery(undefined, { enabled: open });
    const [choices, setChoices] = useState(() => initialChoices(pending));
    const resolve = useResolveGoogleEvents(onResolved);

    const decisions = pending.flatMap((p): Decision[] => {
        const choice = choices[p.key];
        if (!choice || choice.value === LATER) return [];
        if (choice.value === IGNORE) return [{ key: p.key, patientId: null }];
        if (choice.value === NEW_PATIENT) {
            const name = choice.newName.trim();
            return name ? [{ key: p.key, newPatientName: name }] : [];
        }
        return [{ key: p.key, patientId: choice.value }];
    });

    function update(key: string, patch: Partial<Choice>) {
        setChoices((prev) => ({ ...prev, [key]: { ...prev[key], ...patch } }));
    }

    return (
        <AppSheet
            open={open}
            onOpenChange={onOpenChange}
            title={t("review.title")}
            description={t("review.description")}
        >
            <div className="flex flex-col">
                <div className="flex flex-col gap-3">
                    {pending.map((event) => {
                        const choice = choices[event.key];
                        return (
                            <div key={event.key} className="flex flex-col gap-2 rounded-lg border p-3">
                                <div className="flex items-start justify-between gap-3">
                                    <p className="flex min-w-0 flex-wrap items-baseline gap-x-2 text-sm">
                                        <span className="break-words font-medium">{event.title}</span>
                                        <span className="whitespace-nowrap text-xs text-muted-foreground">
                                            {whenLabel(event)}
                                        </span>
                                    </p>
                                    {event.occurrences > 1 && (
                                        <Badge variant="secondary" className="shrink-0">
                                            {t("review.sessions", { count: event.occurrences })}
                                        </Badge>
                                    )}
                                </div>
                                <div className="grid gap-2">
                                    <Select value={choice?.value ?? LATER} onValueChange={(value) => update(event.key, { value })}>
                                        <SelectTrigger aria-label={t("review.patientOf", { title: event.title })} className="w-full">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value={LATER}>{t("review.later")}</SelectItem>
                                            <SelectItem value={IGNORE}>
                                                {event.recurring ? t("review.ignoreSeries") : t("review.ignoreEvent")}
                                            </SelectItem>
                                            <SelectItem value={NEW_PATIENT}>{t("review.newPatient")}</SelectItem>
                                            {patients && patients.length > 0 && <SelectSeparator />}
                                            {patients?.map((p) => (
                                                <SelectItem key={p.id} value={p.id}>
                                                    {p.nome}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    {choice?.value === NEW_PATIENT && (
                                        <Input
                                            aria-label={t("review.newPatientName")}
                                            value={choice.newName}
                                            onChange={(e) => update(event.key, { newName: e.target.value })}
                                            placeholder={t("review.newPatientPlaceholder")}
                                        />
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
                <AppSheetFooter>
                    <Button variant="outline" onClick={() => onOpenChange(false)}>
                        {t("common:close")}
                    </Button>
                    <Button
                        onClick={() => resolve.mutate({ decisions })}
                        disabled={decisions.length === 0 || resolve.isPending}
                        id="btn-google-review-save"
                    >
                        {resolve.isPending ? t("review.importing") : t("review.save", { count: decisions.length })}
                    </Button>
                </AppSheetFooter>
            </div>
        </AppSheet>
    );
}
