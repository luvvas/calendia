import { Copy, Loader2, UserX, Video } from "lucide-react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import type { CallStatus } from "../hooks/use-webrtc-call";

const STATUS_LABEL_KEYS = {
    idle: undefined,
    active: undefined,
    connecting: "status.connecting",
    waiting: "status.waiting",
    ended: "status.ended",
    error: "status.error",
} as const satisfies Record<CallStatus, string | undefined>;

interface CallOverlayProps {
    status: CallStatus;
    errorMessage?: string;
    patientJoinUrl?: string;
}

export function CallOverlay({ status, errorMessage, patientJoinUrl }: CallOverlayProps) {
    const { t } = useTranslation("consulta");
    const labelKey = STATUS_LABEL_KEYS[status];
    const label = labelKey && t(labelKey);

    const copyLink = () => {
        if (!patientJoinUrl) return;
        navigator.clipboard
            .writeText(patientJoinUrl)
            .then(() => toast.success(t("room.linkCopied")))
            .catch(() => toast.error(t("errors.copyLink")));
    };

    return (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-zinc-950/80 z-10">
            {status === "connecting" || status === "waiting" ? (
                <>
                    <Loader2 className="size-10 text-white animate-spin" />
                    <p className="text-white text-lg font-medium">{label}</p>
                    {patientJoinUrl && status === "waiting" && (
                        <div className="flex flex-col items-center gap-2 mt-2">
                            <p className="text-zinc-400 text-sm">{t("room.shareLink")}</p>
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={copyLink}
                                className="gap-2 bg-transparent text-white border-zinc-600 hover:bg-zinc-800"
                            >
                                <Copy className="size-3.5" />
                                {t("room.copyLink")}
                            </Button>
                        </div>
                    )}
                </>
            ) : status === "ended" ? (
                <>
                    <UserX className="size-10 text-zinc-400" />
                    <p className="text-white text-lg font-medium">{t("status.ended")}</p>
                </>
            ) : status === "error" ? (
                <>
                    <Video className="size-10 text-red-400" />
                    <p className="text-white text-lg font-medium">{errorMessage ?? label}</p>
                </>
            ) : null}
        </div>
    );
}
