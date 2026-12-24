import { useState } from "react";
import { Copy, Loader2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { AppSheetFooter } from "@/components/layout/app-sheet";
import { LoadError } from "@/components/load-error";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { dateFormat } from "@/i18n/format";
import { trpc, type RouterOutputs } from "@/lib/trpc";

type PatientLink = RouterOutputs["formRequest"]["create"];

export interface SendingForm {
    sent: { title: string; link: PatientLink } | null;
}

const formatMoment = (date: Date) =>
    dateFormat({ dateStyle: "short", timeStyle: "short", timeZone: "America/Sao_Paulo" }).format(date);

interface SendFormProps {
    sent: SendingForm["sent"];
    isCreating: boolean;
    onCreate: (form: { id: string; title: string }) => void;
    onClose: () => void;
}

export function SendForm({ sent, isCreating, onCreate, onClose }: SendFormProps) {
    const { t } = useTranslation("formularios");
    const [formId, setFormId] = useState("");
    const { data, isPending, refetch } = trpc.form.list.useQuery(undefined, { enabled: !sent });

    if (sent) {
        const { title, link } = sent;
        const copy = async () => {
            try {
                await navigator.clipboard.writeText(link.url);
                toast.success(t("send.copied"));
            } catch {
                toast.error(t("send.copyError"));
            }
        };
        return (
            <div className="flex flex-col gap-4">
                <p className="text-sm font-medium wrap-break-word">{title}</p>
                <div className="space-y-1.5">
                    <Label htmlFor="patient-link">{t("send.link")}</Label>
                    <div className="flex gap-2">
                        <Input id="patient-link" readOnly value={link.url} onFocus={(event) => event.target.select()} />
                        <Button type="button" className="gap-1.5" onClick={copy}>
                            <Copy className="size-4" />
                            {t("send.copy")}
                        </Button>
                    </div>
                </div>
                <p className="text-sm">{t("send.validUntil", { date: formatMoment(link.expiresAt) })}</p>
                <p className="text-sm text-muted-foreground">{t("send.keepHint")}</p>
                <AppSheetFooter>
                    <Button type="button" variant="outline" onClick={onClose}>
                        {t("send.close")}
                    </Button>
                </AppSheetFooter>
            </div>
        );
    }

    if (isPending) return <Skeleton className="mb-5 h-24 w-full" />;
    if (!data) return <LoadError onRetry={() => refetch()} />;

    const forms = data.filter((form) => !form.archivedAt);
    const selected = forms.find((form) => form.id === formId);
    if (forms.length === 0) {
        return (
            <div className="flex flex-col items-center gap-3 py-10 text-center">
                <p className="text-sm text-muted-foreground">{t("send.noForms")}</p>
                <Button asChild size="sm">
                    <Link to="/formularios">{t("send.createForm")}</Link>
                </Button>
            </div>
        );
    }

    return (
        <div className="flex flex-col gap-4">
            <div className="space-y-1.5">
                <Label htmlFor="send-form">{t("send.form")}</Label>
                <Select value={formId} onValueChange={setFormId}>
                    <SelectTrigger id="send-form" className="w-full">
                        <SelectValue placeholder={t("send.formPlaceholder")} />
                    </SelectTrigger>
                    <SelectContent>
                        {forms.map((form) => (
                            <SelectItem key={form.id} value={form.id}>
                                {form.title}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>
            <AppSheetFooter>
                <Button type="button" variant="outline" disabled={isCreating} onClick={onClose}>
                    {t("actions.cancel")}
                </Button>
                <Button disabled={!selected || isCreating} onClick={() => selected && onCreate(selected)}>
                    {isCreating && <Loader2 className="mr-2 size-4 animate-spin" />}
                    {t("send.generate")}
                </Button>
            </AppSheetFooter>
        </div>
    );
}
