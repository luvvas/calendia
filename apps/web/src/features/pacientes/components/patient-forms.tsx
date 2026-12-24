import { useState } from "react";
import { CheckCircle2, Clock, Link2, Link2Off, ListChecks, MessageSquareText } from "lucide-react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { PaperFolder } from "@/components/brand/office-objects";
import { DataTable, type DataTableColumn } from "@/components/data-table";
import { AppSheet } from "@/components/layout/app-sheet";
import { LoadError } from "@/components/load-error";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { dateFormat } from "@/i18n/format";
import { trpc, type RouterOutputs } from "@/lib/trpc";
import { FormAnswers } from "./form-answers";
import { SendForm, type SendingForm } from "./send-form";

type FormRequest = RouterOutputs["formRequest"]["list"][number];

const formatDate = (date: Date) =>
    dateFormat({ day: "2-digit", month: "2-digit", year: "2-digit", timeZone: "America/Sao_Paulo" }).format(date);

function StatusBadge({ request }: { request: FormRequest }) {
    const { t } = useTranslation("formularios");
    if (request.answeredAt) {
        return (
            <Badge className="gap-1 border-transparent bg-emerald-500/15 font-medium text-emerald-700 shadow-none">
                <CheckCircle2 className="hidden size-3 sm:block" />
                {t("requests.answeredOn", { date: formatDate(request.answeredAt) })}
            </Badge>
        );
    }
    if (request.status === "expirado") {
        return (
            <Badge variant="secondary" className="gap-1 font-medium">
                <Link2Off className="hidden size-3 sm:block" />
                {t("requests.expired")}
            </Badge>
        );
    }
    return (
        <Badge variant="outline" className="gap-1 border-amber-200 bg-amber-50 font-medium text-amber-700">
            <Clock className="hidden size-3 sm:block" />
            {t("requests.waitingUntil", { date: formatDate(request.expiresAt) })}
        </Badge>
    );
}

interface PatientFormsProps {
    patientId: string;
    sending: SendingForm | null;
    onSendingChange: (sending: SendingForm | null) => void;
}

export function PatientForms({ patientId, sending, onSendingChange }: PatientFormsProps) {
    const { t } = useTranslation("formularios");
    const utils = trpc.useUtils();
    const [reading, setReading] = useState<FormRequest | null>(null);
    const { data, isPending, refetch } = trpc.formRequest.list.useQuery({ patientId });

    const createMutation = trpc.formRequest.create.useMutation({
        onSuccess: () => utils.formRequest.invalidate(),
        onError: (err) => toast.error(t("send.error", { message: err.message })),
    });
    const renewMutation = trpc.formRequest.renewLink.useMutation({
        onSuccess: () => utils.formRequest.invalidate(),
        onError: (err) => {
            utils.formRequest.invalidate();
            toast.error(t("send.error", { message: err.message }));
        },
    });

    const create = async ({ id, title }: { id: string; title: string }) => {
        const link = await createMutation.mutateAsync({ formId: id, patientId }).catch(() => null);
        if (link) onSendingChange({ sent: { title, link } });
    };
    const renew = async ({ id, title }: FormRequest) => {
        const link = await renewMutation.mutateAsync({ id }).catch(() => null);
        if (link) onSendingChange({ sent: { title, link } });
    };

    const columns: DataTableColumn<FormRequest>[] = [
        {
            header: t("requests.form"),
            className: "w-[42%]",
            render: (request) => <span className="font-medium text-foreground">{request.title}</span>,
        },
        { header: t("requests.status"), className: "w-[28%]", render: (request) => <StatusBadge request={request} /> },
        {
            header: t("requests.sentAt"),
            className: "hidden w-[18%] sm:table-cell",
            render: (request) => <span className="text-xs text-muted-foreground">{formatDate(request.createdAt)}</span>,
        },
        {
            header: "",
            className: "w-[12%] text-right",
            render: (request) => (
                <div className="flex justify-end">
                    {request.answeredAt ? (
                        <Button
                            variant="ghost"
                            size="icon"
                            className="size-8"
                            title={t("requests.viewAnswers")}
                            onClick={() => setReading(request)}
                        >
                            <MessageSquareText className="size-3.5 text-muted-foreground" />
                        </Button>
                    ) : (
                        <Button
                            variant="ghost"
                            size="icon"
                            className="size-8"
                            title={t("requests.newLink")}
                            disabled={renewMutation.isPending}
                            onClick={() => {
                                if (window.confirm(t("requests.newLinkConfirm"))) void renew(request);
                            }}
                        >
                            <Link2 className="size-3.5 text-muted-foreground" />
                        </Button>
                    )}
                </div>
            ),
        },
    ];

    return (
        <>
            {!isPending && !data ? (
                <LoadError onRetry={() => refetch()} />
            ) : (
                <DataTable
                    data={data ?? []}
                    isLoading={isPending}
                    columns={columns}
                    searchPlaceholder={t("requests.search")}
                    searchFilter={(request, query) => request.title.toLowerCase().includes(query.toLowerCase())}
                    emptyState={{
                        title: t("requests.emptyTitle"),
                        description: t("requests.emptyDescription"),
                        icon: ListChecks,
                        art: <PaperFolder className="h-28" />,
                    }}
                />
            )}

            <AppSheet
                open={!!sending}
                onOpenChange={(open) => {
                    if (!open && !createMutation.isPending) onSendingChange(null);
                }}
                title={t("send.title")}
                description={t("send.description")}
            >
                <SendForm
                    sent={sending?.sent ?? null}
                    isCreating={createMutation.isPending}
                    onCreate={create}
                    onClose={() => onSendingChange(null)}
                />
            </AppSheet>

            <AppSheet
                open={!!reading}
                onOpenChange={(open) => {
                    if (!open) setReading(null);
                }}
                title={reading?.title ?? ""}
            >
                {reading && <FormAnswers requestId={reading.id} />}
            </AppSheet>
        </>
    );
}
