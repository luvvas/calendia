import { MonitorX, UserRound } from "lucide-react";
import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";

interface FloatingCallWindowProps {
    target: Window;
    remoteStream: MediaStream | null;
    onStopSharing: () => void;
}

export function FloatingCallWindow({ target, remoteStream, onStopSharing }: FloatingCallWindowProps) {
    const { t } = useTranslation("consulta");
    const videoRef = useRef<HTMLVideoElement>(null);

    useEffect(() => {
        if (videoRef.current) videoRef.current.srcObject = remoteStream;
    }, [remoteStream]);

    return createPortal(
        <div className="flex h-screen flex-col gap-2 bg-zinc-900 p-2 text-white">
            <div className="flex items-center gap-2 rounded-lg bg-primary px-3 py-2 text-sm font-medium text-primary-foreground">
                <span className="size-2 shrink-0 animate-pulse rounded-full bg-white" />
                {t("sharing.active")}
            </div>
            <div className="relative min-h-0 flex-1 overflow-hidden rounded-lg bg-zinc-950">
                {remoteStream ? (
                    <video ref={videoRef} autoPlay playsInline muted className="h-full w-full object-cover" />
                ) : (
                    <div className="flex h-full items-center justify-center text-zinc-500">
                        <UserRound className="size-8" />
                    </div>
                )}
            </div>
            <Button variant="destructive" onClick={onStopSharing} className="gap-2">
                <MonitorX className="size-4" />
                {t("sharing.stop")}
            </Button>
        </div>,
        target.document.body
    );
}
