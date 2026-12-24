import { useTranslation } from "react-i18next";
import { ClipboardList, FileOutput, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { dateFormat } from "@/i18n/format";
import { trpc, type RouterOutputs } from "@/lib/trpc";

interface AccessLogProps {
    patientId: string;
}

const formatMoment = (date: Date) =>
    dateFormat({ dateStyle: "short", timeStyle: "short", timeZone: "America/Sao_Paulo" }).format(date);

type AccessItem = RouterOutputs["clinicalAccessLog"]["list"]["items"][number];

const ISSUED_KEYS = {
    paciente: "accessLog.issuedPaciente",
    representante: "accessLog.issuedRepresentante",
    judicial: "accessLog.issuedJudicial",
} as const;

const formatDay = (day: string) =>
    dateFormat({ dateStyle: "short", timeZone: "UTC" }).format(new Date(`${day}T00:00:00Z`));

function useDescribeItem() {
    const { t } = useTranslation("pacientes");
    return (item: AccessItem) => {
        if (item.action !== "abriu") {
            const from = item.periodFrom && formatDay(item.periodFrom);
            const to = item.periodTo && formatDay(item.periodTo);
            const period =
                from && to
                    ? t("accessLog.period", { from, to })
                    : from
                      ? t("accessLog.periodFrom", { from })
                      : to
                        ? t("accessLog.periodTo", { to })
                        : null;
            const request =
                item.requester && item.requestedOn
                    ? t(ISSUED_KEYS[item.requester], { date: formatDay(item.requestedOn) })
                    : null;
            return {
                Icon: FileOutput,
                title: item.action === "emitiu" ? t("accessLog.issued") : t("accessLog.issueFailed"),
                detail: [request, period].filter(Boolean).join(" · "),
            };
        }
        const isRecord = item.resourceType === "prontuario";
        return {
            Icon: isRecord ? ClipboardList : FileText,
            title: item.title ?? t("accessLog.deletedItem"),
            detail: isRecord ? t("accessLog.record") : t("accessLog.document"),
        };
    };
}

export function AccessLog({ patientId }: AccessLogProps) {
    const { t } = useTranslation("pacientes");
    const describe = useDescribeItem();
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
                    const { Icon, title, detail } = describe(item);
                    return (
                        <li key={item.id} className="flex items-center gap-3 py-3">
                            <Icon className="size-4 shrink-0 text-muted-foreground" />
                            <div className="min-w-0 flex-1">
                                <p className="line-clamp-2 text-sm font-medium">{title}</p>
                                <p className="text-xs text-muted-foreground">{detail}</p>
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
