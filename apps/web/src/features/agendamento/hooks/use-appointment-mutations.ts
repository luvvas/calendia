import { toast } from "sonner";
import { i18n } from "@/i18n";
import { trpc, type RouterOutputs } from "@/lib/trpc";

type GoogleSyncResult = RouterOutputs["appointment"]["syncGoogle"];

function syncSummary(result: GoogleSyncResult): string {
    const imported = i18n.t("agendamento:google.imported", { count: result.imported });
    const updated = i18n.t("agendamento:google.updated", { count: result.updated });
    if (result.imported > 0 && result.updated > 0) {
        return i18n.t("agendamento:google.importedAndUpdated", { imported, updated });
    }
    if (result.imported > 0) return imported;
    if (result.updated > 0) return updated;
    return i18n.t("agendamento:google.nothingNew");
}

export function useSyncGoogleCalendar(onPending: (result: GoogleSyncResult) => void) {
    const utils = trpc.useUtils();
    return trpc.appointment.syncGoogle.useMutation({
        onSuccess: (data) => {
            if (data.imported > 0 || data.updated > 0) {
                utils.appointment.invalidate();
                utils.billing.invalidate();
            }
            if (data.pending.length > 0) {
                onPending(data);
                return;
            }
            toast.success(i18n.t("agendamento:google.synced", { summary: syncSummary(data) }));
        },
        onError: (err) => {
            toast.error(i18n.t("agendamento:google.syncError", { message: err.message }));
        },
    });
}

export function useResolveGoogleEvents(onDone: (result: GoogleSyncResult) => void) {
    const utils = trpc.useUtils();
    return trpc.appointment.resolveGoogleEvents.useMutation({
        onSuccess: (data) => {
            utils.appointment.invalidate();
            utils.billing.invalidate();
            utils.patient.invalidate();
            toast.success(i18n.t("agendamento:google.synced", { summary: syncSummary(data) }));
            onDone(data);
        },
        onError: (err) => {
            toast.error(i18n.t("agendamento:google.importError", { message: err.message }));
        },
    });
}

export function useDisconnectGoogle() {
    const utils = trpc.useUtils();
    return trpc.appointment.disconnectGoogle.useMutation({
        onSuccess: () => {
            utils.appointment.isConnectedGoogle.invalidate();
            toast.success(i18n.t("agendamento:google.disconnected"));
        },
        onError: (err) => {
            toast.error(i18n.t("agendamento:google.disconnectError", { message: err.message }));
        },
    });
}
