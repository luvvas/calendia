import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { OUTCOMES, type Appointment } from "../types";

const LABEL_KEYS = {
    concluido: "outcome.happened",
    faltou: "outcome.missed",
    cancelado: "outcome.cancelled",
} as const;

export function SessionOutcome({ appointment }: { appointment: Appointment }) {
    const { t } = useTranslation("agendamento");
    return (
        <div
            role="group"
            aria-label={t("outcome.groupFor", { name: appointment.patient.name })}
            className="mt-2 border-t pt-2"
        >
            <p className="mb-1.5 text-xs text-muted-foreground">{t("outcome.question")}</p>
            <div className="flex flex-wrap gap-1.5">
                {OUTCOMES.map((outcome) => (
                    <Button
                        key={outcome}
                        type="button"
                        variant={outcome === "concluido" ? "default" : "outline"}
                        size="sm"
                        className="h-7 px-2 text-xs"
                        data-outcome={outcome}
                    >
                        {t(LABEL_KEYS[outcome])}
                    </Button>
                ))}
            </div>
        </div>
    );
}
