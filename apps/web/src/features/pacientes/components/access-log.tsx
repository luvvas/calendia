import { useTranslation } from "react-i18next";
import { ClipboardList, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { dateFormat } from "@/i18n/format";
import { trpc } from "@/lib/trpc";

interface AccessLogProps {
    patientId: string;
}

const formatMoment = (date: Date) =>
    dateFormat({ dateStyle: "short", timeStyle: "short", timeZone: "America/Sao_Paulo" }).format(date);

export function AccessLog({ patientId }: AccessLogProps) {
    const { t } = useTranslation("pacientes");
    const { data, isPending, isError, hasNextPage, isFetchingNextPage, fetchNextPage } =
        trpc.clinicalAccessLog.list.useInfiniteQuery(
            { patientId },
            { getNextPageParam: (page) => page.nextCursor, refetchOnMount: "always" }
        );

    if (isPending) return <Skeleton className="mb-5 h-40 w-full" />;

    if (isError && !data) {
        return <p className="py-8 text-center text-sm text-muted-foreground">{t("accessLog.loadError")}</p>;
    }

    const items = data.pages.flatMap((page) => page.items);

    if (items.length === 0) {
        return <p className="py-8 text-center text-sm text-muted-foreground">{t("accessLog.empty")}</p>;
    }

    return (
        <div className="pb-5">
            <ul className="divide-y">
                {items.map((item) => {
                    const isRecord = item.resourceType === "prontuario";
                    const Icon = isRecord ? ClipboardList : FileText;
                    return (
                        <li key={item.id} className="flex items-center gap-3 py-3">
                            <Icon className="size-4 shrink-0 text-muted-foreground" />
                            <div className="min-w-0 flex-1">
                                <p className="truncate text-sm font-medium">{item.title ?? t("accessLog.deletedItem")}</p>
                                <p className="text-xs text-muted-foreground">
                                    {isRecord ? t("accessLog.record") : t("accessLog.document")}
                                </p>
                            </div>
                            <time dateTime={item.createdAt.toISOString()} className="shrink-0 text-xs tabular-nums text-muted-foreground">
                                {formatMoment(item.createdAt)}
                            </time>
                        </li>
                    );
                })}
            </ul>
            {hasNextPage && (
                <Button
                    variant="outline"
                    size="sm"
                    className="mt-3 w-full"
                    disabled={isFetchingNextPage}
                    onClick={() => fetchNextPage()}
                >
                    {t("accessLog.loadMore")}
                </Button>
            )}
        </div>
    );
}
