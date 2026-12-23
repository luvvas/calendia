import { useTranslation } from "react-i18next";
import { Ban, CheckCircle2, Clock, HandCoins, MessageCircle, Printer, Receipt, Undo2, Wallet } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CoinJar } from "@/components/brand/office-objects";
import { DataTable, type DataTableColumn } from "@/components/data-table";
import { StatsCards } from "@/components/stats-cards";
import { AppSheet } from "@/components/layout/app-sheet";
import { RegisterPaymentForm } from "@/components/billing/register-payment-form";
import { useSendCharge } from "@/components/billing/use-send-charge";
import { paymentMethodName } from "@/components/billing/payment-method";
import { printReceipt, professionalAddress } from "@/components/billing/receipt";
import { dateFormat } from "@/i18n/format";
import { trpc, type RouterOutputs } from "@/lib/trpc";
import { formatCurrency } from "@/utils/format";

type Statement = RouterOutputs["billing"]["patientStatement"];
type Charge = Statement["charges"][number];
type Payment = Statement["payments"][number];

const formatDate = (date: Date) => dateFormat({ timeZone: "America/Sao_Paulo" }).format(date);

function startOfToday() {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
}

function payerOf(p: Statement["patient"]) {
    if (p.responsavelFinanceiroTipo === "responsavel" && p.respLegalNome) {
        return { name: p.respLegalNome, cpf: p.respLegalCpf };
    }
    if (p.responsavelFinanceiroTipo === "outro" && p.responsavelFinanceiroDetalhe) {
        return { name: p.responsavelFinanceiroDetalhe, cpf: null };
    }
    return { name: p.nome ?? "", cpf: p.cpf };
}

function ChargeStatusBadge({ charge }: { charge: Charge }) {
    const { t } = useTranslation("pacientes");
    if (charge.status === "paid") {
        return (
            <Badge className="gap-1 font-medium bg-emerald-500/15 text-emerald-700 shadow-none border-transparent">
                <CheckCircle2 className="size-3" />
                {charge.paidAt ? t("billing.paidOn", { date: formatDate(charge.paidAt) }) : t("billing.paid")}
            </Badge>
        );
    }
    if (charge.status === "waived") {
        return (
            <Badge variant="secondary" className="gap-1 font-medium">
                <Ban className="size-3" />
                {t("billing.waived")}
            </Badge>
        );
    }
    const overdue = charge.dueDate < startOfToday();
    return (
        <Badge
            variant="outline"
            className={`gap-1 font-medium ${overdue ? "text-rose-700 border-rose-200 bg-rose-50" : "text-amber-700 border-amber-200 bg-amber-50"}`}
        >
            <Clock className="size-3" />
            {overdue ? t("billing.overdue") : t("billing.open")}
        </Badge>
    );
}

function openBalance(charges: Charge[]) {
    let total = 0;
    let count = 0;
    for (const c of charges) {
        if (c.status !== "open") continue;
        total += c.amount;
        count++;
    }
    return { total, count };
}

interface PatientBillingActionsProps {
    patientId: string;
    onRegister: () => void;
}

export function PatientBillingActions({ patientId, onRegister }: PatientBillingActionsProps) {
    const { t } = useTranslation("pacientes");
    const sendCharge = useSendCharge();
    const { data } = trpc.billing.patientStatement.useQuery({ patientId });
    const { total, count } = openBalance(data?.charges ?? []);

    return (
        <>
            <Button
                variant="outline"
                size="sm"
                className="gap-1.5 hidden sm:flex"
                disabled={count === 0}
                onClick={() =>
                    sendCharge({
                        patientName: data?.patient.nome ?? "",
                        telefone: data?.patient.telefone ?? null,
                        openCount: count,
                        total,
                    })
                }
            >
                <MessageCircle className="size-4" />
                {t("billing.chargeWhatsApp")}
            </Button>
            <Button size="sm" className="gap-1.5" disabled={count === 0} onClick={onRegister}>
                <HandCoins className="size-4" />
                {t("billing.registerPayment")}
            </Button>
        </>
    );
}

interface PatientBillingProps {
    patientId: string;
    isPaying: boolean;
    onPayingChange: (open: boolean) => void;
}

export function PatientBilling({ patientId, isPaying, onPayingChange }: PatientBillingProps) {
    const { t } = useTranslation("pacientes");
    const utils = trpc.useUtils();
    const { data, isPending } = trpc.billing.patientStatement.useQuery({ patientId });
    const { data: me } = trpc.psychologist.me.useQuery();

    const waiveMutation = trpc.billing.waiveCharge.useMutation({
        onSuccess: () => {
            toast.success(t("billing.waivedToast"));
            utils.billing.invalidate();
        },
        onError: (err) => toast.error(t("billing.waiveError", { message: err.message })),
    });

    const undoMutation = trpc.billing.undoPayment.useMutation({
        onSuccess: () => {
            toast.success(t("billing.undone"));
            utils.billing.invalidate();
            utils.financial.invalidate();
        },
        onError: (err) => toast.error(t("billing.undoError", { message: err.message })),
    });

    const charges = data?.charges ?? [];
    const payments = data?.payments ?? [];
    const { total: openTotal, count: openCount } = openBalance(charges);
    let paidTotal = 0;
    for (const c of charges) if (c.status === "paid") paidTotal += c.amount;

    const handleReceipt = (p: Payment) => {
        if (!data) return;
        const payer = payerOf(data.patient);
        const ok = printReceipt({
            payerName: payer.name,
            payerCpf: payer.cpf,
            patientName: data.patient.nome ?? "",
            amount: p.amount,
            paidAt: p.paidAt,
            method: p.method,
            sessionDates: charges.filter((c) => c.paymentId === p.id).map((c) => c.sessionDate),
            psychologistName: me?.name ?? "",
            psychologistCpf: me?.cpf,
            crp: me?.crp,
            city: me?.city,
            address: me ? professionalAddress(me) : null,
        });
        if (ok && !me?.cpf) toast.info(t("billing.receiptCpfHint"));
        if (!ok) toast.error(t("billing.popupBlocked"));
    };

    const stats = [
        { label: t("billing.open"), value: formatCurrency(openTotal), icon: Wallet, color: "text-primary bg-primary/10" },
        { label: t("billing.openSessions"), value: String(openCount), icon: Clock, color: "text-highlight-foreground bg-highlight" },
        { label: t("billing.totalPaid"), value: formatCurrency(paidTotal), icon: CheckCircle2, color: "text-accent-foreground bg-accent" },
        {
            label: t("billing.sessionPrice"),
            value: data?.patient.valorSessao ? formatCurrency(data.patient.valorSessao) : "—",
            icon: Receipt,
            color: "text-muted-foreground bg-secondary",
        },
    ];

    const chargeColumns: DataTableColumn<Charge>[] = [
        { header: t("billing.session"), className: "w-[22%]", render: (c) => <span className="font-medium text-foreground">{formatDate(c.sessionDate)}</span> },
        { header: t("billing.amount"), className: "w-[20%]", render: (c) => formatCurrency(c.amount) },
        { header: t("billing.dueDate"), className: "w-[20%]", render: (c) => formatDate(c.dueDate) },
        { header: t("billing.status"), className: "w-[26%]", render: (c) => <ChargeStatusBadge charge={c} /> },
        {
            header: "",
            className: "w-[12%] text-right",
            render: (c) =>
                c.status === "open" ? (
                    <div className="flex justify-end">
                        <Button
                            variant="ghost"
                            size="icon"
                            className="size-8"
                            title={t("billing.waive")}
                            disabled={waiveMutation.isPending}
                            onClick={(e) => {
                                e.stopPropagation();
                                if (window.confirm(t("billing.waiveConfirm", { date: formatDate(c.sessionDate) }))) {
                                    waiveMutation.mutate({ chargeId: c.id });
                                }
                            }}
                        >
                            <Ban className="size-3.5 text-muted-foreground hover:text-foreground transition-colors" />
                        </Button>
                    </div>
                ) : null,
        },
    ];

    const paymentColumns: DataTableColumn<Payment>[] = [
        { header: t("billing.date"), className: "w-[25%]", render: (p) => <span className="font-medium text-foreground">{formatDate(p.paidAt)}</span> },
        { header: t("billing.amount"), className: "w-[30%]", render: (p) => <span className="font-semibold text-emerald-600">{formatCurrency(p.amount)}</span> },
        { header: t("billing.method"), className: "w-[25%]", render: (p) => paymentMethodName(p.method) },
        {
            header: "",
            className: "w-[20%] text-right",
            render: (p) => (
                <div className="flex justify-end items-center gap-1">
                    <Button
                        variant="ghost"
                        size="icon"
                        className="size-8"
                        title={t("billing.printReceipt")}
                        onClick={(e) => {
                            e.stopPropagation();
                            handleReceipt(p);
                        }}
                    >
                        <Printer className="size-3.5 text-blue-600" />
                    </Button>
                    <Button
                        variant="ghost"
                        size="icon"
                        className="size-8 text-destructive hover:text-destructive hover:bg-destructive/10"
                        title={t("billing.undo")}
                        disabled={undoMutation.isPending}
                        onClick={(e) => {
                            e.stopPropagation();
                            if (
                                window.confirm(
                                    t("billing.undoConfirm", { amount: formatCurrency(p.amount), date: formatDate(p.paidAt) })
                                )
                            ) {
                                undoMutation.mutate({ paymentId: p.id });
                            }
                        }}
                    >
                        <Undo2 className="size-3.5" />
                    </Button>
                </div>
            ),
        },
    ];

    return (
        <div className="space-y-4">
            <StatsCards items={stats} isLoading={isPending} />

            {data && data.patient.valorSessao === null && (
                <p className="rounded-lg border border-dashed bg-muted/10 p-3 text-sm text-muted-foreground">
                    {t("billing.noPriceHint")}
                </p>
            )}

            <h3 className="font-medium pt-2">{t("billing.chargedSessions")}</h3>

            <DataTable
                data={charges}
                isLoading={isPending}
                columns={chargeColumns}
                searchPlaceholder={t("billing.search")}
                searchFilter={(c, term) => formatDate(c.sessionDate).includes(term)}
                emptyState={{
                    title: t("billing.noCharges"),
                    description: t("billing.noChargesDescription"),
                    icon: Wallet,
                    art: <CoinJar className="h-24" />,
                }}
            />

            <h3 className="font-medium pt-2">{t("billing.paymentsReceived")}</h3>
            <DataTable
                data={payments}
                isLoading={isPending}
                columns={paymentColumns}
                searchPlaceholder={t("billing.search")}
                searchFilter={(p, term) => formatDate(p.paidAt).includes(term)}
                emptyState={{
                    title: t("billing.noPayments"),
                    description: t("billing.noPaymentsDescription"),
                    icon: Receipt,
                    art: <CoinJar className="h-24" />,
                }}
            />

            <AppSheet open={isPaying} onOpenChange={onPayingChange} title={t("billing.registerPaymentTitle")}>
                {isPaying && (
                    <RegisterPaymentForm
                        patientId={patientId}
                        onDone={() => onPayingChange(false)}
                        onCancel={() => onPayingChange(false)}
                    />
                )}
            </AppSheet>
        </div>
    );
}
