import { useTranslation } from "react-i18next";
import { EmptyArt } from "@/components/brand/empty-art";
import { PaperFolder } from "@/components/brand/office-objects";
import { useState } from "react";
import { trpc, type RouterOutputs } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { FileText, Lock, FileCheck, ClipboardCopy, Eye, Paperclip, Pencil, Trash2, FileSpreadsheet, type LucideIcon } from "lucide-react";

type ClinicalRecord = RouterOutputs["clinicalRecord"]["list"][number];
import { toast } from "sonner";
import { format } from "date-fns";
import { dateFnsLocale } from "@/i18n/date-fns-locale";
import { Badge } from "@/components/ui/badge";
import { CATEGORY_LABEL_KEYS } from "../record-title";
import { RecordSheet } from "./record-sheet";
import { RecordViewer } from "./record-viewer";

interface PatientTimelineProps {
    patientId: string;
}

const CATEGORY_ICONS: Record<string, LucideIcon> = {
    evolucao: ClipboardCopy,
    contrato: FileCheck,
    atestado: FileText,
    laudo: FileText,
    documento_externo: Paperclip,
    teste_psicologico: FileSpreadsheet,
    outro: FileText,
};

export function PatientTimeline({ patientId }: PatientTimelineProps) {
    const { t } = useTranslation("pacientes");
    const [viewing, setViewing] = useState<ClinicalRecord | null>(null);
    const [editingId, setEditingId] = useState<string | null>(null);

    const utils = trpc.useUtils();

    const { data: records, isLoading } = trpc.clinicalRecord.list.useQuery({ patientId });

    const finalizeMutation = trpc.clinicalRecord.finalize.useMutation({
        onSuccess: () => {
            toast.success(t("timeline.finalized"));
            utils.clinicalRecord.invalidate();
        },
        onError: (err) => {
            toast.error(t("timeline.finalizeError", { message: err.message }));
        },
    });

    const handleFinalize = (id: string, title: string) => {
        if (window.confirm(t("timeline.finalizeConfirm", { title }))) {
            finalizeMutation.mutate({ id });
        }
    };

    const deleteMutation = trpc.clinicalRecord.delete.useMutation({
        onSuccess: () => {
            toast.success(t("timeline.deleted"));
            utils.clinicalRecord.invalidate();
        },
        onError: (err) => toast.error(t("timeline.deleteError", { message: err.message })),
    });
    const isBusy = finalizeMutation.isPending || deleteMutation.isPending;

    const handleDelete = (id: string, title: string) => {
        if (window.confirm(t("timeline.deleteConfirm", { title }))) deleteMutation.mutate({ id });
    };

    if (isLoading) {
        return <div className="p-4 text-center text-muted-foreground">{t("timeline.loading")}</div>;
    }

    if (viewing) return <RecordViewer record={viewing} onBack={() => setViewing(null)} />;

    return (
        <div className="flex flex-col h-full">
            <div className="flex-1 overflow-y-auto pr-4 pb-12 pt-1">
                {!records || records.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-12 text-center border rounded-lg border-dashed bg-muted/10">
                        <EmptyArt
                            icon={ClipboardCopy}
                            iconClassName="w-12 h-12 text-muted-foreground opacity-20 mb-4"
                            art={<PaperFolder className="h-28" />}
                        />
                        <h4 className="font-medium">{t("timeline.emptyTitle")}</h4>
                        <p className="text-sm text-muted-foreground mt-1 max-w-sm">
                            {t("timeline.emptyDescription")}
                        </p>
                    </div>
                ) : (
                    <div className="relative border-l-2 border-muted ml-6 space-y-8 pb-8">
                        {records.map((record) => {
                            const labelKey = CATEGORY_LABEL_KEYS[record.category];
                            const Icon = CATEGORY_ICONS[record.category] || FileText;
                            const isFinalized = record.status === "finalized";
                            const hasContent = record.hasText || record.hasFile;
                            const dateStr = format(new Date(record.dateOfService), t("timeline.datePattern"), { locale: dateFnsLocale() });

                            return (
                                <div key={record.id} className="relative pl-8">
                                    <div className="absolute -left-[21px] top-0 rounded-full bg-background p-1">
                                        <div className="rounded-full bg-primary p-2">
                                            <Icon className="w-4 h-4 text-primary-foreground" />
                                        </div>
                                    </div>

                                    <div className="rounded-lg border bg-card text-card-foreground shadow-sm">
                                        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 p-4">
                                            <div className="space-y-1">
                                                <div className="flex items-center gap-2">
                                                    <h4 className="font-semibold leading-none">{record.title}</h4>
                                                    {isFinalized ? (
                                                        <Badge variant="outline" className="text-[10px] h-5 border-emerald-500 text-emerald-600 bg-emerald-50/50">
                                                            <Lock className="w-3 h-3 mr-1" /> {t("timeline.signed")}
                                                        </Badge>
                                                    ) : (
                                                        <Badge variant="secondary" className="text-[10px] h-5">
                                                            {t("timeline.draft")}
                                                        </Badge>
                                                    )}
                                                </div>
                                                <p className="text-sm text-muted-foreground">
                                                    {labelKey ? t(labelKey) : record.category} • {dateStr}
                                                </p>
                                                {!hasContent && (
                                                    <p className="text-sm text-muted-foreground">
                                                        {isFinalized ? t("timeline.emptySigned") : t("timeline.emptyDraft")}
                                                    </p>
                                                )}
                                            </div>

                                            <div className="flex flex-wrap items-center gap-2">
                                                {hasContent && (
                                                    <Button variant="secondary" size="sm" className="gap-1.5" onClick={() => setViewing(record)}>
                                                        <Eye className="w-4 h-4" /> {t("timeline.open")}
                                                    </Button>
                                                )}
                                                {!isFinalized && (
                                                    <>
                                                        <Button
                                                            variant="outline"
                                                            size="sm"
                                                            className="gap-1.5"
                                                            disabled={isBusy}
                                                            onClick={() => setEditingId(record.id)}
                                                        >
                                                            <Pencil className="w-4 h-4" /> {t("timeline.edit")}
                                                        </Button>
                                                        <Button
                                                            variant="ghost"
                                                            size="sm"
                                                            className="gap-1.5 text-destructive hover:bg-destructive/10 hover:text-destructive"
                                                            disabled={isBusy}
                                                            onClick={() => handleDelete(record.id, record.title)}
                                                        >
                                                            <Trash2 className="w-4 h-4" /> {t("timeline.delete")}
                                                        </Button>
                                                    </>
                                                )}
                                                {!isFinalized && hasContent && (
                                                    <Button
                                                        variant="outline"
                                                        size="sm"
                                                        className="text-emerald-600 border-emerald-200 hover:bg-emerald-50 hover:text-emerald-700 gap-1.5"
                                                        disabled={isBusy}
                                                        onClick={() => handleFinalize(record.id, record.title)}
                                                    >
                                                        <Lock className="w-4 h-4" /> {t("timeline.sign")}
                                                    </Button>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
            {editingId && (
                <RecordSheet patientId={patientId} recordId={editingId} open onClose={() => setEditingId(null)} />
            )}
        </div>
    );
}
