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
import type { RouterOutputs } from "@/lib/trpc";

export type SeriesScope = "only" | "following";
export type ScopeAction = "edit" | "delete" | "move";
export type ConflictChoice = "skip" | "force";
export type SlotCheckResults = RouterOutputs["appointment"]["checkSlots"];

const SCOPE_TITLES: Record<ScopeAction, string> = {
    edit: "Salvar sessão da série",
    delete: "Excluir sessão da série",
    move: "Remarcar sessão da série",
};

const DATE_FORMAT = new Intl.DateTimeFormat("pt-BR", { weekday: "short", day: "2-digit", month: "2-digit" });

function formatKey(key: string): string {
    const [y, m, d] = key.split("-").map(Number);
    return DATE_FORMAT.format(new Date(y, m - 1, d));
}

export function problemDates(results: SlotCheckResults) {
    return results.filter((r) => r.conflicts.length > 0 || r.roomConflicts.length > 0 || r.outsideSchedule);
}

function reasonOf(result: SlotCheckResults[number]): string {
    if (result.roomConflicts.length > 0) return "sala ocupada";
    if (result.conflicts.length > 0) {
        return result.conflicts
            .map((c) => `${c.startTime}–${c.endTime}${c.patientName ? ` (${c.patientName})` : ""}`)
            .join(", ");
    }
    return "fora do expediente";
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
                        <DialogTitle>{scopeRequest ? SCOPE_TITLES[scopeRequest.action] : ""}</DialogTitle>
                        <DialogDescription>
                            Esta sessão faz parte de uma série semanal. A mudança vale só para ela ou também
                            para as próximas sessões da série?
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => answerScope(null)}>
                            Voltar
                        </Button>
                        <Button variant="outline" onClick={() => answerScope("only")} id="btn-scope-only">
                            Só esta
                        </Button>
                        <Button onClick={() => answerScope("following")} id="btn-scope-following">
                            Esta e as próximas
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            <Dialog open={!!conflictRequest} onOpenChange={(open) => !open && answerConflicts(null)}>
                <DialogContent className="sm:max-w-lg">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                            <AlertTriangle className="size-4 text-amber-600" />
                            {problems.length} das {conflictRequest?.total ?? 0} datas{" "}
                            {problems.length === 1 ? "bate" : "batem"} com outros horários
                        </DialogTitle>
                        <DialogDescription>
                            {roomBlocked
                                ? "A sala está ocupada em pelo menos uma das datas, então essas precisam ser puladas ou ajustadas."
                                : "Confira as datas abaixo antes de continuar."}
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
                            Voltar e ajustar
                        </Button>
                        {!roomBlocked && (
                            <Button
                                variant={conflictRequest?.allowSkip ? "outline" : "default"}
                                onClick={() => answerConflicts("force")}
                                id="btn-conflicts-force"
                            >
                                {conflictRequest?.allowSkip ? "Agendar mesmo assim" : "Continuar mesmo assim"}
                            </Button>
                        )}
                        {conflictRequest?.allowSkip && (
                            <Button onClick={() => answerConflicts("skip")} id="btn-conflicts-skip">
                                Pular essas datas
                            </Button>
                        )}
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );

    return { askScope, askConflicts, dialogs };
}
