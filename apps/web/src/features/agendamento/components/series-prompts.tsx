import { useTranslation } from "react-i18next";
import { useCallback, useState } from "react";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { i18n } from "@/i18n";
import type { RouterOutputs } from "@/lib/trpc";
import { formatWeekdayDate } from "../lib/dates";

export type SeriesScope = "only" | "following";
export type ScopeAction = "edit" | "delete" | "move";
export type ConflictChoice = "skip" | "force";
export type SlotCheckResults = RouterOutputs["appointment"]["checkSlots"];

function formatKey(key: string): string {
    const [y, m, d] = key.split("-").map(Number);
    return formatWeekdayDate(new Date(y, m - 1, d));
}

export function problemDates(results: SlotCheckResults) {
    return results.filter((r) => r.conflicts.length > 0 || r.roomConflicts.length > 0 || r.outsideSchedule);
}

function reasonOf(result: SlotCheckResults[number]): string {
    if (result.roomConflicts.length > 0) return i18n.t("agendamento:conflicts.roomTaken");
    if (result.conflicts.length > 0) {
        return result.conflicts
            .map((c) => `${c.startTime}–${c.endTime}${c.patientName ? ` (${c.patientName})` : ""}`)
            .join(", ");
    }
    return i18n.t("agendamento:conflicts.outsideSchedule");
}

interface ScopeRequest {
    action: ScopeAction;
    resolve: (scope: SeriesScope | null) => void;
}

interface ConflictRequest {
    results: SlotCheckResults;
    total: number;
    allowSkip: boolean;
    resolve: (choice: ConflictChoice | null) => void;
}

export function useSeriesPrompts() {
    const { t } = useTranslation("agendamento");
    const [scopeRequest, setScopeRequest] = useState<ScopeRequest | null>(null);
    const [conflictRequest, setConflictRequest] = useState<ConflictRequest | null>(null);

    const askScope = useCallback(
        (action: ScopeAction) =>
            new Promise<SeriesScope | null>((resolve) => setScopeRequest({ action, resolve })),
        []
    );

    const askConflicts = useCallback(
        (results: SlotCheckResults, total: number, allowSkip: boolean) =>
            new Promise<ConflictChoice | null>((resolve) =>
                setConflictRequest({ results, total, allowSkip, resolve })
            ),
        []
    );

    const answerScope = (scope: SeriesScope | null) => {
        scopeRequest?.resolve(scope);
        setScopeRequest(null);
    };

    const answerConflicts = (choice: ConflictChoice | null) => {
        conflictRequest?.resolve(choice);
        setConflictRequest(null);
    };

    const problems = conflictRequest ? problemDates(conflictRequest.results) : [];
    const roomBlocked = problems.some((p) => p.roomConflicts.length > 0);

    const dialogs = (
        <>
            <Dialog open={!!scopeRequest} onOpenChange={(open) => !open && answerScope(null)}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>{scopeRequest ? t(`scope.title.${scopeRequest.action}`) : ""}</DialogTitle>
                        <DialogDescription>
                            {t("scope.description")}
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => answerScope(null)}>
                            {t("scope.back")}
                        </Button>
                        <Button variant="outline" onClick={() => answerScope("only")} id="btn-scope-only">
                            {t("scope.only")}
                        </Button>
                        <Button onClick={() => answerScope("following")} id="btn-scope-following">
                            {t("scope.following")}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            <Dialog open={!!conflictRequest} onOpenChange={(open) => !open && answerConflicts(null)}>
                <DialogContent className="sm:max-w-lg">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                            <AlertTriangle className="size-4 text-amber-600" />
                            {t("conflicts.title", { count: problems.length, total: conflictRequest?.total ?? 0 })}
                        </DialogTitle>
                        <DialogDescription>
                            {roomBlocked
                                ? t("conflicts.roomBlocked")
                                : t("conflicts.review")}
                        </DialogDescription>
                    </DialogHeader>
                    <ul className="max-h-60 space-y-1 overflow-y-auto text-sm">
                        {problems.map((p) => (
                            <li key={p.date} className="flex justify-between gap-3 rounded-md border px-3 py-1.5">
                                <span className="font-medium capitalize">{formatKey(p.date)}</span>
                                <span className="truncate text-muted-foreground">{reasonOf(p)}</span>
                            </li>
                        ))}
                    </ul>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => answerConflicts(null)}>
                            {t("conflicts.back")}
                        </Button>
                        {!roomBlocked && (
                            <Button
                                variant={conflictRequest?.allowSkip ? "outline" : "default"}
                                onClick={() => answerConflicts("force")}
                                id="btn-conflicts-force"
                            >
                                {conflictRequest?.allowSkip ? t("actions.scheduleAnyway") : t("conflicts.continueAnyway")}
                            </Button>
                        )}
                        {conflictRequest?.allowSkip && (
                            <Button onClick={() => answerConflicts("skip")} id="btn-conflicts-skip">
                                {t("conflicts.skip")}
                            </Button>
                        )}
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );

    return { askScope, askConflicts, dialogs };
}
