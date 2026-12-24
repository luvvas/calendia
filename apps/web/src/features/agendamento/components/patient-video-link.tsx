import { useTranslation } from "react-i18next";
import { Copy, Link2, Loader2, MessageCircle } from "lucide-react";
import { toast } from "sonner";
import { whatsAppUrl } from "@/components/billing/charge-message";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useSession } from "@/lib/auth-client";
import { trpc } from "@/lib/trpc";
import { buildVideoLinkMessage } from "../lib/video-link";

interface PatientVideoLinkProps {
    appointmentId: string;
    patientName: string;
    patientPhone?: string | null;
    date: Date;
    startTime: string;
}

export function PatientVideoLink({ appointmentId, patientName, patientPhone, date, startTime }: PatientVideoLinkProps) {
    const { t } = useTranslation("agendamento");
    const { data: session } = useSession();
    const link = trpc.videoSession.patientLink.useMutation({ onError: () => toast.error(t("patientLink.failed")) });

    if (!link.data) {
        return (
            <div className="space-y-2 rounded-lg border p-3">
                <p className="text-sm font-medium">{t("patientLink.title")}</p>
                <p className="text-xs text-muted-foreground">{t("patientLink.description")}</p>
                <Button type="button" variant="outline" size="sm" disabled={link.isPending} onClick={() => link.mutate({ appointmentId })}>
                    {link.isPending ? <Loader2 className="size-4 animate-spin" /> : <Link2 className="size-4" />}
                    {t("patientLink.show")}
                </Button>
            </div>
        );
    }

    const { url } = link.data;
    const whatsApp = whatsAppUrl(
        patientPhone,
        buildVideoLinkMessage({ patientName, psychologistName: session?.user?.name ?? "", date, startTime, url })
    );
    const copy = async () => {
        try {
            await navigator.clipboard.writeText(url);
            toast.success(t("patientLink.copied"));
        } catch {
            toast.error(t("patientLink.copyError"));
        }
    };

    return (
        <div data-autosave className="space-y-2 rounded-lg border p-3">
            <Label htmlFor="patient-video-link">{t("patientLink.title")}</Label>
            <Input id="patient-video-link" readOnly value={url} onFocus={(event) => event.target.select()} />
            <div className="flex flex-wrap gap-2">
                <Button type="button" variant="outline" size="sm" onClick={copy}>
                    <Copy className="size-4" />
                    {t("patientLink.copy")}
                </Button>
                {whatsApp && (
                    <Button asChild variant="outline" size="sm">
                        <a href={whatsApp} target="_blank" rel="noopener noreferrer">
                            <MessageCircle className="size-4" />
                            {t("patientLink.whatsApp")}
                        </a>
                    </Button>
                )}
            </div>
            <p className="text-xs text-muted-foreground">{whatsApp ? t("patientLink.hint") : t("patientLink.noPhone")}</p>
        </div>
    );
}
