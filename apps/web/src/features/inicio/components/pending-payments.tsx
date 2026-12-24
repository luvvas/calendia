import { format } from "date-fns";
import { ArrowDownLeft, ArrowUpRight, Wallet } from "lucide-react";
import { useTranslation } from "react-i18next";
import { CoinJar } from "@/components/brand/office-objects";
import { HomePanel, MoreItems } from "./home-panel";
import { dateFormat } from "@/i18n/format";
import { formatCurrency } from "@/utils/format";

const FINANCE_URL = "/financeiro";
const RECEIVABLES_URL = "/financeiro?aba=receber";

export type HomePendingPayment = {
    id: string;
    type: "income" | "expense";
    patientNome: string | null;
    amount: number;
    date: Date;
    isOverdue: boolean;
} & ({ source: "transaction"; description: string } | { source: "charge"; openCount: number; overdueTotal: number });

interface PendingPaymentsProps {
    isLoading?: boolean;
    payments: HomePendingPayment[];
    total: number;
    chargeCount: number;
    sessionsToReceive: number;
    transactionsToReceive: number;
}

export function PendingPayments({
    payments,
    total,
    chargeCount,
    sessionsToReceive,
    transactionsToReceive,
    isLoading,
}: PendingPaymentsProps) {
    const { t } = useTranslation("inicio");
    const toReceive = [
        sessionsToReceive > 0 && t("payments.fromSessions", { amount: formatCurrency(sessionsToReceive) }),
        transactionsToReceive > 0 && t("payments.fromTransactions", { amount: formatCurrency(transactionsToReceive) }),
    ].filter(Boolean);
    const dueDate = dateFormat({ day: "2-digit", month: "2-digit", timeZone: "America/Sao_Paulo" });
    const visibleCharges = payments.filter((p) => p.source === "charge").length;
    const hiddenCharges = chargeCount - visibleCharges;
    const hiddenTransactions = total - chargeCount - (payments.length - visibleCharges);
    return (
        <HomePanel
            isLoading={isLoading}
            title={t("payments.title")}
            description={toReceive.length > 0 ? toReceive.join(" · ") : t("payments.nothingToReceive")}
            action={{ label: t("payments.action"), to: chargeCount > 0 ? RECEIVABLES_URL : FINANCE_URL }}
            isEmpty={payments.length === 0}
            empty={{
                icon: Wallet,
                art: <CoinJar className="h-20" />,
                title: t("payments.emptyTitle"),
                description: t("payments.emptyDescription"),
            }}
        >
            <ul className="flex-1 divide-y">
                {payments.map((p) => {
                    const isIncome = p.type === "income";
                    const isCharge = p.source === "charge";
                    const date = isCharge ? dueDate.format(p.date) : format(p.date, "dd/MM");
                    const description = isCharge ? t("payments.sessions", { count: p.openCount }) : p.description;
                    const isPartlyOverdue = isCharge && p.overdueTotal > 0 && p.overdueTotal < p.amount;
                    const overdueLabel = isPartlyOverdue
                        ? t("payments.partlyOverdue", { amount: formatCurrency(p.overdueTotal), date })
                        : t("payments.overdue", { date });
                    const Icon = isIncome ? ArrowDownLeft : ArrowUpRight;
                    return (
                        <li key={`${p.source}-${p.id}`} className="flex items-center gap-3 px-4 py-3">
                            <div
                                className={`flex size-9 shrink-0 items-center justify-center rounded-lg ${
                                    isIncome ? "bg-emerald-500/10 text-emerald-600" : "bg-rose-500/10 text-rose-600"
                                }`}
                            >
                                <Icon className="size-4" />
                            </div>
                            <div className="min-w-0 flex-1">
                                <p className="truncate text-sm font-medium text-foreground">
                                    {p.patientNome || description}
                                </p>
                                <p className="truncate text-xs text-muted-foreground">
                                    {isIncome ? t("payments.receivable") : t("payments.payable")}
                                    {p.patientNome ? ` · ${description}` : ""}
                                </p>
                            </div>
                            <div className="shrink-0 text-right">
                                <p className="text-xs font-semibold tabular-nums text-foreground">{formatCurrency(p.amount)}</p>
                                <p className={`text-xs ${p.isOverdue ? "font-medium text-rose-600" : "text-muted-foreground"}`}>
                                    {p.isOverdue ? overdueLabel : date}
                                </p>
                            </div>
                        </li>
                    );
                })}
            </ul>
            <MoreItems count={hiddenCharges} to={RECEIVABLES_URL} label={t("payments.moreCharges", { count: hiddenCharges })} />
            <MoreItems count={hiddenTransactions} to={FINANCE_URL} label={t("payments.moreTransactions", { count: hiddenTransactions })} />
        </HomePanel>
    );
}
