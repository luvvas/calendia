import { useTranslation } from "react-i18next";
import { LoadError } from "@/components/load-error";
import { Skeleton } from "@/components/ui/skeleton";
import { dateFormat } from "@/i18n/format";
import { trpc } from "@/lib/trpc";

const formatMoment = (date: Date) =>
    dateFormat({ dateStyle: "short", timeStyle: "short", timeZone: "America/Sao_Paulo" }).format(date);

export function FormAnswers({ requestId }: { requestId: string }) {
    const { t } = useTranslation("formularios");
    const { data, isPending, refetch } = trpc.formRequest.getById.useQuery({ id: requestId });

    if (isPending) return <Skeleton className="mb-5 h-48 w-full" />;
    if (!data) return <LoadError onRetry={() => refetch()} />;

    const describe = (value: string | number | boolean | undefined) => {
        if (value === undefined) return null;
        if (typeof value === "boolean") return value ? t("answers.yes") : t("answers.no");
        if (typeof value === "number") return t("answers.scale", { value });
        return value;
    };

    return (
        <div className="pb-5">
            {data.answeredAt && (
                <p className="mb-4 text-xs text-muted-foreground">{t("answers.answeredOn", { date: formatMoment(data.answeredAt) })}</p>
            )}
            <dl className="space-y-4">
                {data.questions.map((question) => {
                    const answer = describe(data.answers?.[question.id]);
                    return (
                        <div key={question.id} className="space-y-1">
                            <dt className="text-sm whitespace-pre-line text-muted-foreground wrap-break-word">{question.label}</dt>
                            <dd className="text-sm font-medium whitespace-pre-line wrap-break-word">
                                {answer ?? <span className="font-normal text-muted-foreground italic">{t("answers.none")}</span>}
                            </dd>
                        </div>
                    );
                })}
            </dl>
        </div>
    );
}
