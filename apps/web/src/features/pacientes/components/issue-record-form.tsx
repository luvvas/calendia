import { useEffect, useRef, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { AppSheetFooter } from "@/components/layout/app-sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { dateFormat, localeHeader } from "@/i18n/format";
import { logger } from "@/lib/logger";
import { trpc } from "@/lib/trpc";
import { downloadResponse } from "@/utils/download";

interface IssueRecordFormProps {
    patientId: string;
    onClose: () => void;
}

const DAY = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" });
const today = () => DAY.format(new Date());
const formatDate = (date: Date) => dateFormat({ dateStyle: "short", timeZone: "America/Sao_Paulo" }).format(date);

export function IssueRecordForm({ patientId, onClose }: IssueRecordFormProps) {
    const { t } = useTranslation("pacientes");
    const utils = trpc.useUtils();
    const [requester, setRequester] = useState("paciente");
    const [requestedOn, setRequestedOn] = useState(today);
    const [from, setFrom] = useState("");
    const [to, setTo] = useState("");
    const [testIds, setTestIds] = useState<string[]>([]);
    const [isIssuing, setIsIssuing] = useState(false);
    const request = useRef<AbortController | null>(null);

    useEffect(() => () => request.current?.abort(), []);

    const { data: records } = trpc.clinicalRecord.list.useQuery({ patientId });
    const { data: documents } = trpc.document.list.useQuery({ patientId, isTemplate: false });

    const inPeriod = (date: Date) => {
        const day = DAY.format(date);
        return (!from || day >= from) && (!to || day <= to);
    };
    const periodRecords = (records ?? []).filter((r) => inPeriod(r.dateOfService));
    const clinical = periodRecords.filter((r) => r.category !== "teste_psicologico");
    const tests = periodRecords.filter((r) => r.category === "teste_psicologico" && r.status === "finalized").length;
    const drafts = clinical.filter((r) => r.status !== "finalized").length;
    const items = [
        ...clinical.filter((r) => r.status === "finalized").map((r) => ({ id: r.id, title: r.title, date: r.dateOfService })),
        ...(documents ?? []).filter((d) => inPeriod(d.createdAt)).map((d) => ({ id: d.id, title: d.title, date: d.createdAt })),
    ].sort((a, b) => a.date.getTime() - b.date.getTime());
    const isLoaded = !!records && !!documents;
    const isEmpty = isLoaded && items.every((item) => testIds.includes(item.id));

    const toggle = (id: string) =>
        setTestIds((current) => (current.includes(id) ? current.filter((other) => other !== id) : [...current, id]));
    const dateInvalid = !requestedOn || requestedOn > today();
    const periodInvalid = !!from && !!to && from > to;

    const handleSubmit = async (event: FormEvent) => {
        event.preventDefault();
        setIsIssuing(true);
        const controller = new AbortController();
        request.current = controller;
        try {
            const response = await fetch(
                `${import.meta.env.VITE_API_URL || ""}/api/patients/${encodeURIComponent(patientId)}/record-issue`,
                {
                    method: "POST",
                    headers: { ...localeHeader(), "Content-Type": "application/json" },
                    credentials: "include",
                    signal: controller.signal,
                    body: JSON.stringify({ requester, requestedOn, from: from || undefined, to: to || undefined, testMaterialIds: testIds }),
                }
            );
            if (!response.ok) {
                const body = await response.json().catch(() => null);
                toast.error(body?.message ?? t("issue.error"));
                return;
            }
            await downloadResponse(response, `prontuario-${today()}.zip`);
            toast.success(t("issue.done"));
            onClose();
        } catch (error) {
            if (controller.signal.aborted) return;
            logger.error("Erro ao emitir prontuário", error);
            toast.error(t("issue.error"));
        } finally {
            setIsIssuing(false);
            utils.clinicalAccessLog.invalidate();
        }
    };

    return (
        <form onSubmit={handleSubmit} className="flex flex-col gap-6">
            <div className="flex-1 space-y-5">
                <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                        <Label htmlFor="issue-requester">{t("issue.requester")}</Label>
                        <Select value={requester} onValueChange={setRequester}>
                            <SelectTrigger id="issue-requester" className="w-full">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="paciente">{t("issue.requesterPatient")}</SelectItem>
                                <SelectItem value="representante">{t("issue.requesterGuardian")}</SelectItem>
                                <SelectItem value="judicial">{t("issue.requesterCourt")}</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="space-y-1.5">
                        <Label htmlFor="issue-requested-on">{t("issue.requestedOn")}</Label>
                        <Input
                            id="issue-requested-on"
                            type="date"
                            max={today()}
                            value={requestedOn}
                            onChange={(e) => setRequestedOn(e.target.value)}
                        />
                        {dateInvalid && <p className="text-xs text-destructive">{t("issue.dateInvalid")}</p>}
                    </div>
                    <div className="space-y-1.5">
                        <Label htmlFor="issue-from">{t("issue.from")}</Label>
                        <Input id="issue-from" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
                    </div>
                    <div className="space-y-1.5">
                        <Label htmlFor="issue-to">{t("issue.to")}</Label>
                        <Input id="issue-to" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
                    </div>
                </div>
                {periodInvalid ? (
                    <p className="text-xs text-destructive">{t("issue.periodInvalid")}</p>
                ) : (
                    <p className="text-xs text-muted-foreground">{t("issue.periodHint")}</p>
                )}

                {!isLoaded ? (
                    <Skeleton className="h-20 w-full" />
                ) : (
                    <div className="space-y-2 rounded-lg border p-4 text-sm">
                        <p className="font-medium">{t("issue.included")}</p>
                        {items.length > 0 && (
                            <>
                                <p className="text-xs text-muted-foreground">{t("issue.itemsHint")}</p>
                                <ul className="divide-y">
                                    {items.map((item) => (
                                        <li key={item.id}>
                                            <label className="flex cursor-pointer items-center gap-3 py-2">
                                                <input
                                                    type="checkbox"
                                                    className="size-4 shrink-0 accent-primary"
                                                    checked={!testIds.includes(item.id)}
                                                    disabled={isIssuing}
                                                    onChange={() => toggle(item.id)}
                                                />
                                                <span className="min-w-0 flex-1 break-words">{item.title}</span>
                                                <span className="shrink-0 text-xs text-muted-foreground">{formatDate(item.date)}</span>
                                            </label>
                                        </li>
                                    ))}
                                </ul>
                            </>
                        )}
                        {isEmpty && <p className="text-muted-foreground">{t("issue.empty")}</p>}
                        {drafts > 0 && <p className="text-amber-700">{t("issue.drafts", { count: drafts })}</p>}
                        {tests > 0 && <p className="text-muted-foreground">{t("issue.tests", { count: tests })}</p>}
                    </div>
                )}
            </div>

            <AppSheetFooter>
                <Button type="button" variant="outline" onClick={onClose} disabled={isIssuing}>
                    {t("actions.cancel")}
                </Button>
                <Button type="submit" disabled={isIssuing || !isLoaded || isEmpty || dateInvalid || periodInvalid}>
                    {isIssuing && <Loader2 className="mr-2 size-4 animate-spin" />}
                    {t("issue.submit")}
                </Button>
            </AppSheetFooter>
        </form>
    );
}
