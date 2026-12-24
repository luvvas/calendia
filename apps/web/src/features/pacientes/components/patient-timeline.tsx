import { useTranslation } from "react-i18next";
import { EmptyArt } from "@/components/brand/empty-art";
import { PaperFolder } from "@/components/brand/office-objects";
import { useState } from "react";
import { trpc, type RouterOutputs } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { ClipboardCopy, Eye, Lock, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";
import { dateFnsLocale } from "@/i18n/date-fns-locale";
import { LoadError } from "@/components/load-error";
import { Skeleton } from "@/components/ui/skeleton";
import { dateFormat } from "@/i18n/format";
import { cn } from "@/lib/utils";
import { groupByMonth } from "../record-months";
import { CategoryBadge, StatusBadge } from "./record-badges";
import { RecordSheet } from "./record-sheet";
import { RecordViewer } from "./record-viewer";

type ClinicalRecord = RouterOutputs["clinicalRecord"]["list"][number];

interface PatientTimelineProps {
    patientId: string;
}

export function PatientTimeline({ patientId }: PatientTimelineProps) {
    const { t } = useTranslation("pacientes");
    const [viewingId, setViewingId] = useState<string | null>(null);
    const [editingId, setEditingId] = useState<string | null>(null);

    const utils = trpc.useUtils();

    const { data: records, isPending, refetch } = trpc.clinicalRecord.list.useQuery({ patientId });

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

    if (isPending) {
        return (
            <div className="w-full max-w-5xl space-y-3" aria-label={t("timeline.loading")} aria-busy>
                <Skeleton className="h-5 w-40" />
                {[0, 1, 2].map((i) => (
                    <Skeleton key={i} className="h-24 w-full rounded-xl" />
                ))}
            </div>
        );
    }

    if (!records) return <LoadError onRetry={() => void refetch()} />;

    const viewing = records.find((record) => record.id === viewingId);
    if (viewing) return <RecordViewer record={viewing} onBack={() => setViewingId(null)} />;

    const drafts = records.filter((record) => record.status !== "finalized").length;

    return (
        <div className="h-full overflow-y-auto pb-12">
            <div className="w-full max-w-5xl px-0.5">
                {records.length === 0 ? (
                    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed bg-card/50 px-6 py-12 text-center">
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
                    <>
                        <p className="mb-5 text-sm text-muted-foreground">
                            {t("timeline.recordCount", { count: records.length })}
                            {drafts > 0 && (
                                <span className="font-medium text-amber-800 dark:text-amber-300">
                                    {" · "}
                                    {t("timeline.draftCount", { count: drafts })}
                                </span>
                            )}
                        </p>
                        <div className="space-y-7">
                            {groupByMonth(records).map((group) => (
                                <section key={group.month} className="space-y-3">
                                    <h3 className="flex items-center gap-3 text-sm font-semibold text-muted-foreground after:h-px after:flex-1 after:bg-border">
                                        <span className="first-letter:uppercase">
                                            {dateFormat({ month: "long", year: "numeric" }).format(group.records[0].dateOfService)}
                                        </span>
                                    </h3>
                                    {group.records.map((record) => (
                                        <RecordCard
                                            key={record.id}
                                            record={record}
                                            isBusy={isBusy}
                                            onOpen={() => setViewingId(record.id)}
                                            onEdit={() => setEditingId(record.id)}
                                            onDelete={() => handleDelete(record.id, record.title)}
                                            onSign={() => handleFinalize(record.id, record.title)}
                                        />
                                    ))}
                                </section>
                            ))}
                        </div>
                    </>
                )}
            </div>
            {editingId && (
                <RecordSheet patientId={patientId} recordId={editingId} open onClose={() => setEditingId(null)} />
            )}
        </div>
    );
}

interface RecordCardProps {
    record: ClinicalRecord;
    isBusy: boolean;
    onOpen: () => void;
    onEdit: () => void;
    onDelete: () => void;
    onSign: () => void;
}

function RecordCard({ record, isBusy, onOpen, onEdit, onDelete, onSign }: RecordCardProps) {
    const { t } = useTranslation("pacientes");
    const isFinalized = record.status === "finalized";
    const hasContent = record.hasText || record.hasFile;

    return (
        <article
            className={cn(
                "flex gap-4 rounded-xl border bg-card p-4 text-card-foreground shadow-xs transition-shadow hover:shadow-md",
                !isFinalized && "border-amber-500/40"
            )}
        >
            <div aria-hidden className="flex h-14 w-13 shrink-0 flex-col items-center justify-center rounded-lg bg-secondary">
                <span className="text-xl font-semibold leading-none">{record.dateOfService.getDate()}</span>
                <span className="mt-1 text-xs leading-none text-muted-foreground">
                    {dateFormat({ weekday: "short" }).format(record.dateOfService).replace(".", "")}
                </span>
            </div>
            <div className="flex min-w-0 flex-1 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0 space-y-1.5">
                    <h4 className="font-semibold leading-snug wrap-anywhere">{record.title}</h4>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
                        <CategoryBadge category={record.category} />
                        <StatusBadge status={record.status} />
                        <time dateTime={format(record.dateOfService, "yyyy-MM-dd")} className="text-xs text-muted-foreground">
                            {format(record.dateOfService, t("timeline.datePattern"), { locale: dateFnsLocale() })}
                        </time>
                    </div>
                    {!hasContent && (
                        <p className="text-sm text-muted-foreground">
                            {isFinalized ? t("timeline.emptySigned") : t("timeline.emptyDraft")}
                        </p>
                    )}
                </div>
                <div className="flex shrink-0 flex-wrap items-center gap-2 max-sm:-ml-1.5">
                    {!isFinalized && (
                        <>
                            <Button
                                variant="ghost"
                                size="icon-sm"
                                className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                                aria-label={t("timeline.delete")}
                                title={t("timeline.delete")}
                                disabled={isBusy}
                                onClick={onDelete}
                            >
                                <Trash2 className="size-4" />
                            </Button>
                            <Button
                                variant="ghost"
                                size="icon-sm"
                                className="text-muted-foreground"
                                aria-label={t("timeline.edit")}
                                title={t("timeline.edit")}
                                disabled={isBusy}
                                onClick={onEdit}
                            >
                                <Pencil className="size-4" />
                            </Button>
                        </>
                    )}
                    {hasContent && (
                        <Button variant="outline" size="sm" className="gap-1.5" onClick={onOpen}>
                            <Eye className="size-4" /> {t("timeline.open")}
                        </Button>
                    )}
                    {!isFinalized && hasContent && (
                        <Button size="sm" className="gap-1.5" disabled={isBusy} onClick={onSign}>
                            <Lock className="size-4" /> {t("timeline.sign")}
                        </Button>
                    )}
                </div>
            </div>
        </article>
    );
}
