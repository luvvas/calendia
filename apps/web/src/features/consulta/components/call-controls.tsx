import {
    Maximize2,
    MessageSquare,
    Mic,
    MicOff,
    Minimize2,
    MonitorUp,
    MonitorX,
    PenLine,
    PhoneOff,
    Video,
    VideoOff,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { LocalDevice } from "../hooks/use-local-media";
import type { CallStatus } from "../hooks/use-webrtc-call";
import type { SelfViewPrefs } from "../lib/self-view-position";
import { DeviceControl } from "./device-control";
import { LayoutMenu } from "./layout-menu";

const controlClass = "bg-zinc-800 hover:bg-zinc-700 text-white";

function canShareScreen() {
    return typeof navigator !== "undefined" && typeof navigator.mediaDevices?.getDisplayMedia === "function";
}

interface CallControlsProps {
    isPsychologist: boolean;
    status: CallStatus;
    media: { audio: LocalDevice; video: LocalDevice };
    onSwitchAudioDevice?: (deviceId: string) => Promise<void>;
    onSwitchVideoDevice?: (deviceId: string) => Promise<void>;
    isSharingScreen: boolean;
    onToggleScreenShare: () => void;
    boardOpen: boolean;
    onToggleBoard: () => void;
    selfViewPrefs: SelfViewPrefs;
    onSelfViewPrefsChange: (patch: Partial<SelfViewPrefs>) => void;
    chatOpen: boolean;
    unread: number;
    onToggleChat: () => void;
    isFullscreen: boolean;
    onToggleFullscreen: () => void;
    onEndCall: () => void;
}

export function CallControls({
    isPsychologist,
    status,
    media,
    onSwitchAudioDevice,
    onSwitchVideoDevice,
    isSharingScreen,
    onToggleScreenShare,
    boardOpen,
    onToggleBoard,
    selfViewPrefs,
    onSelfViewPrefsChange,
    chatOpen,
    unread,
    onToggleChat,
    isFullscreen,
    onToggleFullscreen,
    onEndCall,
}: CallControlsProps) {
    const { t } = useTranslation("consulta");

    return (
        <div className="absolute bottom-6 left-0 right-0 z-20 flex flex-wrap items-center justify-center gap-2 px-2 sm:gap-3">
            <DeviceControl
                device={media.audio}
                onIcon={Mic}
                offIcon={MicOff}
                title={t("room.microphone")}
                emptyLabel={t("room.noMicrophone")}
                fallbackLabel={(id) => t("room.microphoneFallback", { id })}
                onSwitch={onSwitchAudioDevice}
            />
            <DeviceControl
                device={media.video}
                onIcon={Video}
                offIcon={VideoOff}
                title={t("room.camera")}
                emptyLabel={t("room.noCamera")}
                fallbackLabel={(id) => t("room.cameraFallback", { id })}
                onSwitch={onSwitchVideoDevice}
            />

            {isPsychologist && canShareScreen() && (
                <Button
                    variant="secondary"
                    size="lg"
                    aria-label={isSharingScreen ? t("room.stopSharingScreen") : t("room.shareScreen")}
                    aria-pressed={isSharingScreen}
                    title={isSharingScreen ? t("room.stopSharingScreen") : t("room.shareScreen")}
                    disabled={status !== "active" && !isSharingScreen}
                    onClick={onToggleScreenShare}
                    className={cn(
                        "rounded-full px-4",
                        isSharingScreen ? "bg-primary hover:bg-primary/90 text-primary-foreground" : controlClass
                    )}
                >
                    {isSharingScreen ? <MonitorX className="size-5" /> : <MonitorUp className="size-5" />}
                </Button>
            )}

            {isPsychologist && (
                <Button
                    variant="secondary"
                    size="lg"
                    aria-label={boardOpen ? t("room.closeBoard") : t("room.openBoard")}
                    aria-pressed={boardOpen}
                    title={boardOpen ? t("room.closeBoard") : t("room.openBoard")}
                    disabled={status !== "active"}
                    onClick={onToggleBoard}
                    className={cn(
                        "rounded-full px-4",
                        boardOpen ? "bg-primary hover:bg-primary/90 text-primary-foreground" : controlClass
                    )}
                >
                    <PenLine className="size-5" />
                </Button>
            )}

            <LayoutMenu prefs={selfViewPrefs} onPrefsChange={onSelfViewPrefsChange} />

            <Button
                variant="secondary"
                size="lg"
                aria-label={unread > 0 ? t("chat.unread", { count: unread }) : t("chat.button")}
                aria-pressed={chatOpen}
                title={t("chat.button")}
                onClick={onToggleChat}
                className={cn(
                    "relative rounded-full px-4",
                    chatOpen ? "bg-primary hover:bg-primary/90 text-primary-foreground" : controlClass
                )}
            >
                <MessageSquare className="size-5" />
                {unread > 0 && (
                    <span
                        aria-hidden="true"
                        className="absolute -top-1 -right-1 flex min-w-5 h-5 items-center justify-center rounded-full bg-red-500 px-1 text-[11px] font-semibold text-white"
                    >
                        {unread > 9 ? "9+" : unread}
                    </span>
                )}
            </Button>

            <Button
                variant="secondary"
                size="lg"
                aria-label={isFullscreen ? t("room.exitFullscreen") : t("room.fullscreen")}
                title={isFullscreen ? t("room.exitFullscreen") : t("room.fullscreen")}
                onClick={onToggleFullscreen}
                className={cn("hidden sm:inline-flex rounded-full px-4", controlClass)}
            >
                {isFullscreen ? <Minimize2 className="size-5" /> : <Maximize2 className="size-5" />}
            </Button>
            <Button
                variant="destructive"
                size="lg"
                aria-label={t("room.endCall")}
                onClick={onEndCall}
                className="rounded-full gap-2 px-4 sm:px-6"
            >
                <PhoneOff className="size-5" />
                <span className="hidden sm:inline">{t("room.endCall")}</span>
            </Button>
        </div>
    );
}
