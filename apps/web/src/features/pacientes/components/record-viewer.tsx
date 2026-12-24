import { useTranslation } from "react-i18next";
import { ArrowLeft, Download } from "lucide-react";
import { LoadError } from "@/components/load-error";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { trpc, type RouterOutputs } from "@/lib/trpc";
import { safeUrl } from "@/utils/safe-url";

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
        <div className="flex h-full flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-4">
                <div className="flex min-w-0 flex-wrap items-center gap-3">
                    <Button variant="outline" size="sm" onClick={onBack} className="gap-1.5">
                        <ArrowLeft className="w-4 h-4" /> {t("timeline.back")}
                    </Button>
                    <h3 className="font-medium text-lg">{record.title}</h3>
                </div>
                {record.hasFile && (
                    <Button size="sm" onClick={handleDownload} disabled={!fileUrl} className="gap-1.5">
                        <Download className="size-4" /> {t("timeline.downloadPdf")}
                    </Button>
                )}
            </div>
            <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto">
                {record.hasText &&
                    (text.data?.isUnreadable ? (
                        <p className="text-sm text-destructive">{t("timeline.unreadable")}</p>
                    ) : text.data ? (
                        <article className="max-w-3xl shrink-0 whitespace-pre-wrap rounded-lg border bg-card p-5 text-base leading-relaxed wrap-anywhere">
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
