import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import { buildChargeMessage, whatsAppUrl } from "./charge-message";

export interface SendChargeInput {
    patientName: string;
    telefone: string | null;
    openCount: number;
    total: number;
}

export function useSendCharge() {
    const { t } = useTranslation("financeiro");
    const { data: me } = trpc.psychologist.me.useQuery();

    return (input: SendChargeInput) => {
        const text = buildChargeMessage({
            patientName: input.patientName,
            openCount: input.openCount,
            total: input.total,
            psychologistName: me?.name ?? "",
            city: me?.city,
            pixKey: me?.pixKey,
        });
        const url = whatsAppUrl(input.telefone, text);
        if (!url) {
            toast.error(t("charge.phoneRequired"));
            return;
        }
        if (!me?.pixKey) toast.info(t("charge.pixKeyMissing"));
        window.open(url, "_blank", "noopener");
    };
}
