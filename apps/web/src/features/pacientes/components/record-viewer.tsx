import { useTranslation } from "react-i18next";
import { format } from "date-fns";
import { ArrowLeft, Download } from "lucide-react";
import { LoadError } from "@/components/load-error";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { dateFnsLocale } from "@/i18n/date-fns-locale";
import { trpc, type RouterOutputs } from "@/lib/trpc";
import { safeUrl } from "@/utils/safe-url";
import { CategoryBadge, StatusBadge } from "./record-badges";

interface RecordViewerProps {
    record: RouterOutputs["clinicalRecord"]["list"][number];
    onBack: () => void;
}

export function RecordViewer({ record, onBack }: RecordViewerProps) {
    const { t } = useTranslation("pacientes");
    const text = trpc.clinicalRecord.getById.useQuery({ id: record.id }, { enabled: record.hasText, gcTime: 0 });
    const file = trpc.clinicalRecord.getDownloadUrl.useQuery({ id: record.id }, { enabled: record.hasFile });
    const fileUrl = safeUrl(file.data?.url, { allowPdfDataUrl: true });

    const handleDownload = () => {
        if (!fileUrl) return;
        const link = document.createElement("a");
        link.href = fileUrl;
        link.download = `${record.title}.pdf`;
        link.click();
    };

    return (
        <div className="flex h-full w-full max-w-5xl flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <Button variant="ghost" size="sm" onClick={onBack} className="-ml-2 gap-1.5 text-muted-foreground">
                    <ArrowLeft className="size-4" /> {t("timeline.back")}
                </Button>
                {record.hasFile && (
                    <Button size="sm" onClick={handleDownload} disabled={!fileUrl} className="gap-1.5">
                        <Download className="size-4" /> {t("timeline.downloadPdf")}
                    </Button>
                )}
            </div>
            <header className="space-y-2 border-b pb-4">
                <h3 className="text-xl font-semibold leading-snug wrap-anywhere">{record.title}</h3>
                <div className="flex flex-wrap items-center gap-2">
                    <CategoryBadge category={record.category} />
                    <StatusBadge status={record.status} />
                    <time dateTime={format(record.dateOfService, "yyyy-MM-dd")} className="text-sm text-muted-foreground">
                        {format(record.dateOfService, t("timeline.datePattern"), { locale: dateFnsLocale() })}
                    </time>
                </div>
            </header>
            <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto pb-6">
                {record.hasText &&
                    (text.data?.isUnreadable ? (
                        <p className="text-sm text-destructive">{t("timeline.unreadable")}</p>
                    ) : text.data ? (
                        <article className="max-w-3xl shrink-0 whitespace-pre-wrap rounded-xl border bg-card px-5 py-6 text-base leading-7 shadow-xs sm:px-10 sm:py-8 wrap-anywhere">
                            {text.data.textContent}
                        </article>
                    ) : text.isPending ? (
                        <Skeleton className="h-40 w-full shrink-0" />
                    ) : (
                        <LoadError onRetry={() => void text.refetch()} />
                    ))}
                {record.hasFile && (
                    <div className="min-h-[60vh] flex-1 overflow-hidden rounded-md border bg-muted/20">
                        {file.isPending ? (
                            <Skeleton className="h-full min-h-[60vh] w-full" />
                        ) : file.isError ? (
                            <LoadError onRetry={() => void file.refetch()} />
                        ) : fileUrl ? (
                            <iframe src={`${fileUrl}#toolbar=0`} className="h-full min-h-[60vh] w-full border-none" title={record.title} />
                        ) : (
                            <p className="p-8 text-center text-muted-foreground">{t("timeline.noPdf")}</p>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}
