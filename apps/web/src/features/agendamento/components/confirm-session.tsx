import { useTranslation } from "react-i18next";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Appointment, CardStatus } from "../types";

const CONFIRMED: CardStatus = "confirmado";

export function ConfirmSession({ appointment }: { appointment: Appointment }) {
    const { t } = useTranslation("agendamento");
    return (
        <div className="mt-2 border-t pt-2">
            <Button
                type="button"
                size="sm"
                className="h-7 px-2 text-xs"
                aria-label={t("outcome.confirmFor", { name: appointment.patient.name })}
                data-outcome={CONFIRMED}
            >
                <Check className="size-3" />
                {t("status.confirmed")}
            </Button>
        </div>
    );
}
