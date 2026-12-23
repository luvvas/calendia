import { Button } from "@/components/ui/button";
import { Expand, Shrink } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { logger } from "@/lib/logger";
import { cn } from "@/lib/utils";
import { useCallChat } from "../hooks/use-call-chat";
import { useCallFraming } from "../hooks/use-call-framing";
import { isFloatingWindowSupported, useFloatingWindow } from "../hooks/use-floating-window";
import { useFullscreen } from "../hooks/use-fullscreen";
import { useLocalMedia } from "../hooks/use-local-media";
import { useSelfViewPrefs } from "../hooks/use-self-view-prefs";
import type { CallChannel, CallStatus, ScreenShareResult, ScreenSurface } from "../hooks/use-webrtc-call";
import { useWhiteboard } from "../hooks/use-whiteboard";
import type { VideoFit } from "../lib/framing";
import { CallControls } from "./call-controls";
import { CallOverlay } from "./call-overlay";
import { ChatPanel } from "./chat-panel";
import { FloatingCallWindow } from "./floating-call-window";
import { FramingGuide } from "./framing-guide";
import { ScreenShareChooser } from "./screen-share-chooser";
import { SelfView } from "./self-view";
import { SharingPreview } from "./sharing-preview";
import { Whiteboard } from "./whiteboard";

interface ConsultaRoomProps {
    role: "psychologist" | "patient";
    localStream: MediaStream | null;
    remoteStream: MediaStream | null;
    status: CallStatus;
    errorMessage?: string;
    patientJoinUrl?: string;
    channel: CallChannel;
    isSharingScreen: boolean;
    screenStream: MediaStream | null;
    remoteSharingScreen: boolean;
    onStartScreenShare: (surface: ScreenSurface) => Promise<ScreenShareResult>;
    onStopScreenShare: () => Promise<void>;
    onEndCall: () => void;
    onSwitchAudioDevice?: (deviceId: string) => Promise<void>;
    onSwitchVideoDevice?: (deviceId: string) => Promise<void>;
}

export function ConsultaRoom({
    role,
    localStream,
    remoteStream,
    status,
    errorMessage,
    patientJoinUrl,
    channel,
    isSharingScreen,
    screenStream,
    remoteSharingScreen,
    onStartScreenShare,
    onStopScreenShare,
    onEndCall,
    onSwitchAudioDevice,
    onSwitchVideoDevice,
}: ConsultaRoomProps) {
    const { t } = useTranslation("consulta");
    const remoteVideoRef = useRef<HTMLVideoElement | null>(null);
    const localVideoRef = useRef<HTMLVideoElement>(null);
    const containerRef = useRef<HTMLDivElement>(null);

    const [swapped, setSwapped] = useState(false);
    const [chatOpen, setChatOpen] = useState(false);
    const [chooserOpen, setChooserOpen] = useState(false);
    const [remoteFit, setRemoteFit] = useState<VideoFit>("cover");
    const [mainVideo, setMainVideo] = useState<HTMLVideoElement | null>(null);
    const { floatingWindow, open: openFloating, close: closeFloating } = useFloatingWindow();
    const canFloat = isFloatingWindowSupported();
    const { prefs: selfViewPrefs, updatePrefs: updateSelfViewPrefs } = useSelfViewPrefs();
    const sideBySide = selfViewPrefs.layout === "side-by-side";
    const showSwapped = swapped && !sideBySide;

    const isPsychologist = role === "psychologist";
    const callActive = status !== "ended" && status !== "error";
    const keepSession = isPsychologist || callActive;
    const chat = useCallChat(channel, chatOpen, keepSession);
    const board = useWhiteboard(channel, isPsychologist, keepSession);

    const attachMainVideo = useCallback((element: HTMLVideoElement | null) => {
        remoteVideoRef.current = element;
        setMainVideo(element);
    }, []);

    const mainFit: VideoFit = remoteSharingScreen ? "contain" : remoteFit;
    const guideLabel = isPsychologist ? t("room.patientSeesArea") : t("room.psychologistSeesArea");
    const media = useLocalMedia(localStream);
    const { isFullscreen, toggleFullscreen } = useFullscreen(containerRef);
    const { selfFrame, sideFrame, setSideLocalCell } = useCallFraming({
        channel,
        localStream,
        localVideoRef,
        mainVideo,
        mainFit,
        showSwapped,
        sideBySide,
        guideEnabled: status === "active" && !isSharingScreen,
    });

    useEffect(() => {
        if (!isSharingScreen) closeFloating();
    }, [isSharingScreen, closeFloating]);

    useEffect(() => {
        if (remoteVideoRef.current) remoteVideoRef.current.srcObject = showSwapped ? localStream : remoteStream;
        if (localVideoRef.current) localVideoRef.current.srcObject = showSwapped ? remoteStream : localStream;
    }, [remoteStream, localStream, showSwapped, sideBySide]);

    const handleScreenShareError = useCallback((error: unknown) => {
        if (error instanceof DOMException && error.name === "NotAllowedError") return;
        logger.error("Erro no compartilhamento de tela", error);
        toast.error(t("errors.shareScreen"));
    }, [t]);

    const toggleScreenShare = useCallback(() => {
        if (isSharingScreen) {
            onStopScreenShare().catch(handleScreenShareError);
            return;
        }
        setChooserOpen(true);
    }, [isSharingScreen, onStopScreenShare, handleScreenShareError]);

    const stopSharing = useCallback(() => {
        onStopScreenShare().catch(handleScreenShareError);
    }, [onStopScreenShare, handleScreenShareError]);

    const openFloatingWindow = useCallback(() => {
        openFloating().catch((error: unknown) => {
            logger.error("Erro ao abrir a janela flutuante", error);
            toast.error(t("errors.floatingWindow"));
        });
    }, [openFloating, t]);

    const chooseSurface = useCallback(
        (surface: ScreenSurface) => {
            setChooserOpen(false);
            onStartScreenShare(surface)
                .then((result) => {
                    if (result === "browser-tab") {
                        toast.error(
                            t("errors.browserTab")
                        );
                    }
                })
                .catch(handleScreenShareError);
        },
        [onStartScreenShare, handleScreenShareError, t]
    );

    return (
        <div ref={containerRef} className="relative h-svh w-full bg-zinc-600 overflow-hidden">
            <div
                className={cn(
                    "absolute inset-y-0 left-0 flex items-center justify-center overflow-hidden",
                    chatOpen ? "right-0 md:right-80" : "right-0"
                )}
            >
                {sideBySide ? (
                    <div className="absolute inset-0 grid grid-rows-2 gap-2 px-2 pt-12 pb-24 landscape:grid-cols-2 landscape:grid-rows-1">
                        <video
                            ref={attachMainVideo}
                            autoPlay
                            playsInline
                            className={cn(
                                "h-full w-full min-h-0 rounded-xl bg-zinc-900",
                                mainFit === "contain" ? "object-contain" : "object-cover"
                            )}
                        />
                        <div ref={setSideLocalCell} className="relative min-h-0 overflow-hidden rounded-xl bg-zinc-900">
                            <video
                                ref={localVideoRef}
                                autoPlay
                                playsInline
                                muted
                                className="h-full w-full object-cover"
                            />
                            {sideFrame && <FramingGuide frame={sideFrame} label={guideLabel} />}
                        </div>
                    </div>
                ) : (
                    <video
                        ref={attachMainVideo}
                        autoPlay
                        playsInline
                        muted={showSwapped}
                        className={cn(
                            "absolute inset-0 h-full w-full",
                            !showSwapped && mainFit === "contain" ? "object-contain bg-zinc-950" : "object-cover"
                        )}
                    />
                )}

                {board.open && status === "active" && <Whiteboard board={board} canDraw={isPsychologist} />}

                {status !== "active" && (
                    <CallOverlay status={status} errorMessage={errorMessage} patientJoinUrl={patientJoinUrl} />
                )}

                {!sideBySide && (
                    <SelfView
                        videoRef={localVideoRef}
                        muted={!showSwapped}
                        contain={showSwapped && remoteSharingScreen}
                        prefs={selfViewPrefs}
                        onPrefsChange={updateSelfViewPrefs}
                        onSwap={() => setSwapped((s) => !s)}
                        onMinimize={() => setSwapped(false)}
                        guide={
                            !showSwapped && selfFrame ? (
                                <FramingGuide frame={selfFrame} label={guideLabel} />
                            ) : undefined
                        }
                    />
                )}

                {chooserOpen && (
                    <ScreenShareChooser onChoose={chooseSurface} onCancel={() => setChooserOpen(false)} />
                )}

                {isSharingScreen && (
                    <SharingPreview
                        screenStream={screenStream}
                        canFloat={canFloat}
                        floating={floatingWindow !== null}
                        onFloat={openFloatingWindow}
                        onStop={stopSharing}
                    />
                )}

                {floatingWindow && isSharingScreen && (
                    <FloatingCallWindow
                        target={floatingWindow}
                        remoteStream={remoteStream}
                        onStopSharing={stopSharing}
                    />
                )}

                <div className="absolute top-0 left-0 right-0 z-20 flex items-center justify-between gap-2 px-4 py-3">
                    <span className="text-xs text-zinc-400 font-medium tracking-wide uppercase">
                        {t("room.inProgress")}
                    </span>
                    {status === "active" && !remoteSharingScreen && (
                        <Button
                            variant="ghost"
                            size="sm"
                            aria-pressed={remoteFit === "contain"}
                            onClick={() => setRemoteFit((fit) => (fit === "cover" ? "contain" : "cover"))}
                            className="gap-1.5 rounded-full bg-zinc-900/60 text-xs text-white hover:bg-zinc-800 hover:text-white"
                        >
                            {remoteFit === "cover" ? <Shrink className="size-3.5" /> : <Expand className="size-3.5" />}
                            {remoteFit === "cover" ? t("room.showWholeImage") : t("room.fillScreen")}
                        </Button>
                    )}
                </div>

                <CallControls
                    isPsychologist={isPsychologist}
                    status={status}
                    media={media}
                    onSwitchAudioDevice={onSwitchAudioDevice}
                    onSwitchVideoDevice={onSwitchVideoDevice}
                    isSharingScreen={isSharingScreen}
                    onToggleScreenShare={toggleScreenShare}
                    boardOpen={board.open}
                    onToggleBoard={() => board.setOpen(!board.open)}
                    selfViewPrefs={selfViewPrefs}
                    onSelfViewPrefsChange={updateSelfViewPrefs}
                    chatOpen={chatOpen}
                    unread={chat.unread}
                    onToggleChat={() => setChatOpen((open) => !open)}
                    isFullscreen={isFullscreen}
                    onToggleFullscreen={toggleFullscreen}
                    onEndCall={onEndCall}
                />
            </div>

            {chatOpen && (
                <ChatPanel
                    messages={chat.messages}
                    canSend={channel.open}
                    onSend={chat.send}
                    onClose={() => setChatOpen(false)}
                />
            )}
        </div>
    );
}
