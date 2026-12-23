import { useEffect, useReducer, useState } from "react";
import { logger } from "@/lib/logger";

export interface LocalDevice {
    enabled: boolean;
    devices: MediaDeviceInfo[];
    activeDeviceId: string | undefined;
    toggle: () => void;
}

export function useLocalMedia(localStream: MediaStream | null): { audio: LocalDevice; video: LocalDevice } {
    const [, forceRender] = useReducer((n: number) => n + 1, 0);
    const [audioDevices, setAudioDevices] = useState<MediaDeviceInfo[]>([]);
    const [videoDevices, setVideoDevices] = useState<MediaDeviceInfo[]>([]);

    useEffect(() => {
        const mediaDevices = navigator.mediaDevices;
        if (!mediaDevices) return;
        let cancelled = false;

        const loadDevices = () => {
            mediaDevices
                .enumerateDevices()
                .then((devices) => {
                    if (cancelled) return;
                    setAudioDevices(devices.filter((d) => d.kind === "audioinput"));
                    setVideoDevices(devices.filter((d) => d.kind === "videoinput"));
                })
                .catch((error) => logger.error("Erro ao listar dispositivos de mídia", error));
        };

        loadDevices();
        mediaDevices.addEventListener("devicechange", loadDevices);
        return () => {
            cancelled = true;
            mediaDevices.removeEventListener("devicechange", loadDevices);
        };
    }, [localStream]);

    const describe = (track: MediaStreamTrack | undefined, devices: MediaDeviceInfo[]): LocalDevice => ({
        enabled: track?.enabled ?? true,
        devices,
        activeDeviceId: track?.getSettings().deviceId,
        toggle: () => {
            if (!track) return;
            track.enabled = !track.enabled;
            forceRender();
        },
    });

    return {
        audio: describe(localStream?.getAudioTracks()[0], audioDevices),
        video: describe(localStream?.getVideoTracks()[0], videoDevices),
    };
}
