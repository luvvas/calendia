import { MonitorX, PictureInPicture2 } from "lucide-react";
import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";

interface SharingPreviewProps {
    screenStream: MediaStream | null;
    canFloat: boolean;
    floating: boolean;
    onFloat: () => void;
    onStop: () => void;
}

export function SharingPreview({ screenStream, canFloat, floating, onFloat, onStop }: SharingPreviewProps) {
    const { t } = useTranslation("consulta");
    const videoRef = useRef<HTMLVideoElement>(null);

    useEffect(() => {
        if (videoRef.current) videoRef.current.srcObject = screenStream;
    }, [screenStream]);

    return (
        <section
            aria-label={t("sharing.label")}
            className="absolute top-12 left-1/2 z-20 w-64 -translate-x-1/2 space-y-2 rounded-xl border-2 border-primary bg-zinc-900/95 p-2 text-white shadow-2xl"
        >
            <div className="flex items-center gap-2 px-1 text-xs font-medium">
                <span className="size-2 shrink-0 animate-pulse rounded-full bg-red-500" />
                {t("sharing.patientSees")}
            </div>
            <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                aria-label={t("sharing.previewLabel")}
                className="aspect-video w-full rounded-md bg-black object-contain"
            />
            {canFloat && !floating && (
                <p className="px-1 text-[11px] leading-snug text-zinc-300">
                    {t("sharing.floatHint")}
                </p>
            )}
            <div className="flex gap-2">
                {canFloat && !floating && (
                    <Button size="sm" autoFocus onClick={onFloat} className="flex-1 gap-1.5">
                        <PictureInPicture2 className="size-3.5" />
                        {t("sharing.float")}
                    </Button>
                )}
                <Button size="sm" variant="destructive" onClick={onStop} className="flex-1 gap-1.5">
                    <MonitorX className="size-3.5" />
                    {t("sharing.stopShort")}
                </Button>
            </div>
        </section>
    );
}
