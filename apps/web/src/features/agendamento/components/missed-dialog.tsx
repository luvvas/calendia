import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import type { Appointment } from "../types";

interface MissedDialogProps {
    appointment: Appointment | null;
    onClose: () => void;
    onConfirm: (appointment: Appointment, chargeMissed: boolean) => void;
}

export function MissedDialog({ appointment, onClose, onConfirm }: MissedDialogProps) {
    const { t } = useTranslation("agendamento");
    const confirm = (chargeMissed: boolean) => {
        if (appointment) onConfirm(appointment, chargeMissed);
        onClose();
    };
    return (
        <Dialog open={!!appointment} onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>{t("missedDialog.title")}</DialogTitle>
                    <DialogDescription>
                        {t("missedDialog.description", { name: appointment?.patient.name ?? "" })}
                    </DialogDescription>
                </DialogHeader>
                <DialogFooter>
                    <Button variant="outline" onClick={() => confirm(false)}>
                        {t("missedDialog.free")}
                    </Button>
                    <Button onClick={() => confirm(true)}>{t("missedDialog.charge")}</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
