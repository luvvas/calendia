import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { dateFormat } from "@/i18n/format";
import { trpc, type RouterOutputs } from "@/lib/trpc";
import { formatCurrency } from "@/utils/format";

type Uncharged = RouterOutputs["billing"]["uncharged"][number];

export function UnchargedSessions() {
    const { t } = useTranslation("financeiro");
    const { data } = trpc.billing.uncharged.useQuery();
    if (!data?.length) return null;
    return (
        <section className="rounded-lg border border-highlight bg-highlight/20" aria-labelledby="uncharged-title">
            <div className="border-b border-highlight px-4 py-3">
                <h3 id="uncharged-title" className="font-medium">{t("uncharged.title")}</h3>
                <p className="text-sm text-muted-foreground">{t("uncharged.description")}</p>
            </div>
            <ul className="max-h-80 divide-y divide-highlight overflow-y-auto">
                {data.map((row) => (
                    <UnchargedRow key={row.patientId} row={row} />
                ))}
            </ul>
        </section>
    );
}

function UnchargedRow({ row }: { row: Uncharged }) {
    const { t } = useTranslation("financeiro");
    const utils = trpc.useUtils();
    const [price, setPrice] = useState("");
    const [skipped, setSkipped] = useState<ReadonlySet<string>>(new Set());
    const [isPicking, setPicking] = useState(false);
    const selected = row.sessions.filter((session) => !skipped.has(session.id));
    const appointmentIds = selected.map((session) => session.id);
    const count = selected.length;
    const day = dateFormat({ dateStyle: "short", timeZone: "America/Sao_Paulo" });
    const firstDay = day.format(row.sessions[0]!.date);
    const lastDay = day.format(row.sessions.at(-1)!.date);
    const inputId = `price-${row.patientId}`;

    const refresh = () => {
        utils.billing.invalidate();
        utils.patient.invalidate();
    };
    const onError = (err: { message: string }) => toast.error(t("uncharged.error", { message: err.message }));
    const charge = trpc.billing.chargeSessions.useMutation({
        onSuccess: ({ sessions }) => {
            toast.success(t("uncharged.charged", { count: sessions }));
            refresh();
        },
        onError,
    });
    const waive = trpc.billing.waiveSessions.useMutation({
        onSuccess: ({ sessions }) => {
            toast.success(t("uncharged.waived", { count: sessions }));
            refresh();
        },
        onError,
    });
    const isBusy = charge.isPending || waive.isPending;

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const amount = row.valorSessao ?? Number(price);
        if (!(amount > 0)) {
            toast.error(t("uncharged.priceRequired"));
            return;
        }
        const total = formatCurrency(amount * count);
        if (count > 1 && !window.confirm(t("uncharged.confirmCharge", { count, name: row.nome ?? "", total }))) return;
        charge.mutate({
            patientId: row.patientId,
            appointmentIds,
            valorSessao: row.valorSessao === null ? amount : undefined,
        });
    };

    const handleWaive = () => {
        if (window.confirm(t("uncharged.confirmWaive", { count, name: row.nome ?? "" }))) {
            waive.mutate({ patientId: row.patientId, appointmentIds });
        }
    };

    const toggle = (id: string) => {
        const next = new Set(skipped);
        if (!next.delete(id)) next.add(id);
        setSkipped(next);
    };

    return (
        <li>
            <form onSubmit={handleSubmit} className="flex flex-wrap items-end gap-3 px-4 py-3">
                <div className="min-w-48 flex-1 self-center">
                    <p className="font-medium">{row.nome ?? "—"}</p>
                    <p className="text-sm text-muted-foreground">
                        {t("uncharged.sessions", { count: row.sessions.length })} ·{" "}
                        {firstDay === lastDay ? firstDay : t("uncharged.period", { from: firstDay, to: lastDay })}
                        {row.valorSessao !== null && ` · ${t("uncharged.each", { amount: formatCurrency(row.valorSessao) })}`}
                    </p>
                    {row.sessions.length > 1 && (
                        <Button
                            type="button"
                            variant="link"
                            size="sm"
                            className="h-auto p-0"
                            aria-expanded={isPicking}
                            onClick={() => setPicking(!isPicking)}
                        >
                            {t("uncharged.pick", { selected: count, total: row.sessions.length })}
                        </Button>
                    )}
                </div>
                {row.valorSessao === null && (
                    <div className="w-36 space-y-1">
                        <Label htmlFor={inputId} className="text-xs">{t("uncharged.price")}</Label>
                        <Input
                            id={inputId}
                            type="number"
                            min="0"
                            step="0.01"
                            placeholder="0,00"
                            value={price}
                            onChange={(e) => setPrice(e.target.value)}
                            disabled={isBusy}
                        />
                    </div>
                )}
                <Button type="button" variant="outline" onClick={handleWaive} disabled={isBusy || count === 0}>
                    {t("uncharged.waive")}
                </Button>
                <Button type="submit" disabled={isBusy || count === 0}>
                    {row.valorSessao === null ? t("uncharged.saveAndCharge") : t("uncharged.charge")}
                </Button>
                {isPicking && (
                    <div className="flex w-full flex-wrap gap-x-5 gap-y-2">
                        {row.sessions.map((session) => (
                            <label key={session.id} className="flex cursor-pointer items-center gap-2 text-sm">
                                <input
                                    type="checkbox"
                                    className="size-4 accent-primary"
                                    checked={!skipped.has(session.id)}
                                    onChange={() => toggle(session.id)}
                                    disabled={isBusy}
                                />
                                {day.format(session.date)}
                            </label>
                        ))}
                    </div>
                )}
            </form>
        </li>
    );
}
