import { useTranslation } from "react-i18next";
import { AppSheetFooter } from "@/components/layout/app-sheet";
import { useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DatePicker } from "@/components/date-picker";
import { trpc, type RouterInputs } from "@/lib/trpc";
import { dateFormat } from "@/i18n/format";
import { formatCurrency } from "@/utils/format";

type PaymentMethod = RouterInputs["billing"]["registerPayment"]["method"];

const METHOD_OPTIONS: PaymentMethod[] = ["pix", "cartao", "transferencia", "dinheiro", "outro"];

interface RegisterPaymentFormProps {
    patientId: string;
    onDone: () => void;
    onCancel: () => void;
}

export function RegisterPaymentForm({ patientId, onDone, onCancel }: RegisterPaymentFormProps) {
    const { t } = useTranslation("financeiro");
    const sessionDate = dateFormat({ timeZone: "America/Sao_Paulo" });
    const utils = trpc.useUtils();
    const { data, isPending } = trpc.billing.patientStatement.useQuery({ patientId });
    const [picked, setPicked] = useState<Set<string> | null>(null);
    const [paidAt, setPaidAt] = useState<Date | undefined>(() => new Date());
    const [method, setMethod] = useState<PaymentMethod>("pix");

    const registerMutation = trpc.billing.registerPayment.useMutation({
        onSuccess: (result) => {
            toast.success(t("payment.success", { amount: formatCurrency(result.amount) }));
            utils.billing.invalidate();
            utils.financial.invalidate();
            onDone();
        },
        onError: (err) => toast.error(t("payment.error", { message: err.message })),
    });

    const openCharges = (data?.charges ?? []).filter((c) => c.status === "open").toSorted(
        (a, b) => a.sessionDate.getTime() - b.sessionDate.getTime()
    );
    const selected = picked ?? new Set(openCharges.map((c) => c.id));
    let total = 0;
    for (const c of openCharges) if (selected.has(c.id)) total += c.amount;

    const toggle = (id: string) => {
        const next = new Set(selected);
        if (next.has(id)) next.delete(id);
        else next.add(id);
        setPicked(next);
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (selected.size === 0) {
            toast.error(t("payment.sessionRequired"));
            return;
        }
        if (!paidAt) {
            toast.error(t("payment.dateRequired"));
            return;
        }
        registerMutation.mutate({ patientId, chargeIds: [...selected], paidAt, method });
    };

    const isSubmitting = registerMutation.isPending;

    return (
        <form onSubmit={handleSubmit} className="flex flex-col h-full gap-4 pt-2">
            <div className="flex-1 space-y-4">
                <div className="space-y-1.5">
                    <p className="text-sm font-medium">{data?.patient.nome ?? t("payment.patientFallback")}</p>
                    <p className="text-xs text-muted-foreground">{t("payment.hint")}</p>
                </div>

                <div className="rounded-lg border divide-y">
                    {isPending ? (
                        <div className="p-3 space-y-2">
                            <Skeleton className="h-5 w-full" />
                            <Skeleton className="h-5 w-2/3" />
                        </div>
                    ) : openCharges.length === 0 ? (
                        <p className="p-4 text-sm text-muted-foreground text-center">{t("payment.empty")}</p>
                    ) : (
                        openCharges.map((c) => (
                            <label key={c.id} className="flex items-center gap-3 p-3 text-sm cursor-pointer hover:bg-muted/40">
                                <input
                                    type="checkbox"
                                    className="size-4 accent-primary"
                                    checked={selected.has(c.id)}
                                    onChange={() => toggle(c.id)}
                                    disabled={isSubmitting}
                                />
                                <span className="flex-1">{t("payment.session", { date: sessionDate.format(c.sessionDate) })}</span>
                                <span className="font-medium">{formatCurrency(c.amount)}</span>
                            </label>
                        ))
                    )}
                </div>

                <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                        <Label htmlFor="paidAt">{t("payment.paidAt")}</Label>
                        <DatePicker id="paidAt" date={paidAt} setDate={setPaidAt} disabled={isSubmitting} />
                    </div>
                    <div className="space-y-1.5">
                        <Label htmlFor="method">{t("payment.method")}</Label>
                        <Select value={method} onValueChange={(v) => setMethod(v as PaymentMethod)} disabled={isSubmitting}>
                            <SelectTrigger id="method" className="w-full">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                {METHOD_OPTIONS.map((option) => (
                                    <SelectItem key={option} value={option}>
                                        {t(`payment.options.${option}`)}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                </div>

                <div className="flex items-center justify-between rounded-lg bg-muted/40 p-3">
                    <span className="text-sm text-muted-foreground">{t("payment.total")}</span>
                    <span className="text-lg font-semibold">{formatCurrency(total)}</span>
                </div>
                <p className="text-xs text-muted-foreground">
                    {t("payment.note")}
                </p>
            </div>

            <AppSheetFooter>
                <Button type="button" variant="outline" onClick={onCancel} disabled={isSubmitting}>
                    {t("payment.cancel")}
                </Button>
                <Button type="submit" disabled={isSubmitting || selected.size === 0}>
                    {isSubmitting && <Loader2 className="mr-2 size-4 animate-spin" />}
                    {t("payment.submit")}
                </Button>
            </AppSheetFooter>
        </form>
    );
}
