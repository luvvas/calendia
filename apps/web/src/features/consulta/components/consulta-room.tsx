import { Button } from "@/components/ui/button";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
    Check,
    ChevronUp,
    Columns2,
    Copy,
    Expand,
    LayoutGrid,
    Loader2,
    Maximize2,
    MessageSquare,
    Mic,
    MicOff,
    Minimize2,
    MonitorUp,
    MonitorX,
    PenLine,
    PhoneOff,
    Shrink,
    UserX,
    Video,
    VideoOff,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { logger } from "@/lib/logger";
import { cn } from "@/lib/utils";
import { useCallChat } from "../hooks/use-call-chat";
import { useElementAspect } from "../hooks/use-element-aspect";
import { isFloatingWindowSupported, useFloatingWindow } from "../hooks/use-floating-window";
import { useSelfViewPrefs } from "../hooks/use-self-view-prefs";
import { useWhiteboard } from "../hooks/use-whiteboard";
import type { CallChannel, CallStatus, ScreenShareResult, ScreenSurface } from "../hooks/use-webrtc-call";
import { sameView, visibleFrame, type VideoFit } from "../lib/framing";
import { SIZE_PRESETS, type SizePreset } from "../lib/self-view-position";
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

const controlClass = "bg-zinc-800 hover:bg-zinc-700 text-white";

const SIZE_LABEL_KEYS = {
    small: "selfView.small",
    medium: "selfView.medium",
    large: "selfView.large",
} as const satisfies Record<SizePreset, string>;

function canShareScreen() {
    return typeof navigator !== "undefined" && typeof navigator.mediaDevices?.getDisplayMedia === "function";
}

const SELF_VIEW_ASPECT = 16 / 9;

type PeerView = { aspect: number; fit: VideoFit };

function trackAspect(stream: MediaStream | null) {
    const settings = stream?.getVideoTracks()[0]?.getSettings();
    if (settings?.aspectRatio) return settings.aspectRatio;
    if (settings?.width && settings?.height) return settings.width / settings.height;
    return SELF_VIEW_ASPECT;
}

const STATUS_LABEL_KEYS = {
    idle: undefined,
    active: undefined,
    connecting: "status.connecting",
    waiting: "status.waiting",
    ended: "status.ended",
    error: "status.error",
} as const satisfies Record<CallStatus, string | undefined>;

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

    const [, forceRender] = useReducer((n: number) => n + 1, 0);
    const [isFullscreen, setIsFullscreen] = useState(false);
    const [swapped, setSwapped] = useState(false);
    const [audioDevices, setAudioDevices] = useState<MediaDeviceInfo[]>([]);
    const [videoDevices, setVideoDevices] = useState<MediaDeviceInfo[]>([]);
    const [chatOpen, setChatOpen] = useState(false);
    const [chooserOpen, setChooserOpen] = useState(false);
    const [remoteFit, setRemoteFit] = useState<VideoFit>("cover");
    const [peerView, setPeerView] = useState<PeerView | null>(null);
    const [mainVideo, setMainVideo] = useState<HTMLVideoElement | null>(null);
    const [sideLocalCell, setSideLocalCell] = useState<HTMLDivElement | null>(null);
    const mainAspect = useElementAspect(mainVideo);
    const sideLocalAspect = useElementAspect(sideLocalCell);
    const lastSentViewRef = useRef<PeerView | null>(null);
    const [ownVideoAspect, setOwnVideoAspect] = useState<number | null>(null);
    const { floatingWindow, open: openFloating, close: closeFloating } = useFloatingWindow();
    const canFloat = isFloatingWindowSupported();
    const { open: channelOpen, send: sendChannel, subscribe } = channel;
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

    const viewForPeer = useMemo<PeerView | null>(() => {
        if (showSwapped) return { aspect: SELF_VIEW_ASPECT, fit: "cover" };
        if (!mainAspect) return null;
        return { aspect: mainAspect, fit: mainFit };
    }, [showSwapped, mainAspect, mainFit]);

    useEffect(() => {
        if (!channelOpen) {
            lastSentViewRef.current = null;
            return;
        }
        if (!viewForPeer || sameView(lastSentViewRef.current, viewForPeer)) return;
        if (sendChannel({ t: "view", aspect: viewForPeer.aspect, fit: viewForPeer.fit })) {
            lastSentViewRef.current = viewForPeer;
        }
    }, [channelOpen, sendChannel, viewForPeer]);

    useEffect(
        () =>
            subscribe((message) => {
                if (message.t === "view") setPeerView({ aspect: message.aspect, fit: message.fit });
            }),
        [subscribe]
    );

    const ownAspect = ownVideoAspect ?? trackAspect(localStream);
    const guideLabel = isPsychologist ? t("room.patientSeesArea") : t("room.psychologistSeesArea");
    const showGuide = status === "active" && !isSharingScreen && peerView !== null;
    const selfFrame = showGuide ? visibleFrame(ownAspect, SELF_VIEW_ASPECT, peerView.aspect, peerView.fit) : null;
    const sideFrame =
        showGuide && sideLocalAspect
            ? visibleFrame(ownAspect, sideLocalAspect, peerView.aspect, peerView.fit)
            : null;

    useEffect(() => {
        const element = localVideoRef.current;
        if (!element || showSwapped) return;
        const measure = () => {
            if (element.videoWidth > 0 && element.videoHeight > 0) {
                setOwnVideoAspect(element.videoWidth / element.videoHeight);
            }
        };
        element.addEventListener("loadedmetadata", measure);
        element.addEventListener("resize", measure);
        return () => {
            element.removeEventListener("loadedmetadata", measure);
            element.removeEventListener("resize", measure);
        };
    }, [showSwapped, sideBySide, localStream]);

    useEffect(() => {
        if (!isSharingScreen) closeFloating();
    }, [isSharingScreen, closeFloating]);

    useEffect(() => {
        if (remoteVideoRef.current) remoteVideoRef.current.srcObject = showSwapped ? localStream : remoteStream;
        if (localVideoRef.current) localVideoRef.current.srcObject = showSwapped ? remoteStream : localStream;
    }, [remoteStream, localStream, showSwapped, sideBySide]);

    useEffect(() => {
        const handleChange = () => setIsFullscreen(!!document.fullscreenElement);
        document.addEventListener("fullscreenchange", handleChange);
        return () => document.removeEventListener("fullscreenchange", handleChange);
    }, []);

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

    const audioTrack = localStream?.getAudioTracks()[0];
    const videoTrack = localStream?.getVideoTracks()[0];
    const micEnabled = audioTrack?.enabled ?? true;
    const cameraEnabled = videoTrack?.enabled ?? true;
    const activeAudioDeviceId = audioTrack?.getSettings().deviceId;
    const activeVideoDeviceId = videoTrack?.getSettings().deviceId;

    const copyLink = useCallback(() => {
        if (!patientJoinUrl) return;
        navigator.clipboard
            .writeText(patientJoinUrl)
            .then(() => toast.success(t("room.linkCopied")))
            .catch(() => toast.error(t("errors.copyLink")));
    }, [patientJoinUrl, t]);

    const toggleMic = useCallback(() => {
        const track = localStream?.getAudioTracks()[0];
        if (!track) return;
        track.enabled = !track.enabled;
        forceRender();
    }, [localStream]);

    const toggleCamera = useCallback(() => {
        const track = localStream?.getVideoTracks()[0];
        if (!track) return;
        track.enabled = !track.enabled;
        forceRender();
    }, [localStream]);

    const switchDevice = useCallback(
        (switcher: ((deviceId: string) => Promise<void>) | undefined, deviceId: string) => {
            if (!switcher) return;
            switcher(deviceId).catch((error) => {
                logger.error("Erro ao trocar dispositivo de mídia", error);
                toast.error(t("errors.switchDevice"));
            });
        },
        [t]
    );

    const toggleFullscreen = useCallback(() => {
        if (!containerRef.current) return;
        if (!document.fullscreenElement) {
            containerRef.current.requestFullscreen();
        } else {
            document.exitFullscreen();
        }
    }, []);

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

    const showOverlay = status !== "active";
    const labelKey = STATUS_LABEL_KEYS[status];
    const label = labelKey && t(labelKey);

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

                {showOverlay && (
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

                <div className="absolute bottom-6 left-0 right-0 z-20 flex flex-wrap items-center justify-center gap-2 px-2 sm:gap-3">
                    <div className="flex rounded-full overflow-hidden">
                        <Button
                            variant="secondary"
                            size="lg"
                            onClick={toggleMic}
                            className={`rounded-l-full rounded-r-none px-4 border-r border-zinc-600 ${micEnabled
                                ? "bg-zinc-800 hover:bg-zinc-700 text-white"
                                : "bg-red-900/80 hover:bg-red-900 text-red-300"
                                }`}
                        >
                            {micEnabled ? <Mic className="size-5" /> : <MicOff className="size-5" />}
                        </Button>
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button
                                    variant="secondary"
                                    size="lg"
                                    className={`rounded-l-none rounded-r-full px-2 ${micEnabled
                                        ? "bg-zinc-800 hover:bg-zinc-700 text-white"
                                        : "bg-red-900/80 hover:bg-red-900 text-red-300"
                                        }`}
                                >
                                    <ChevronUp className="size-3.5" />
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent
                                side="top"
                                className="bg-zinc-900 border-zinc-700 text-white min-w-52"
                            >
                                <DropdownMenuLabel className="text-zinc-400">{t("room.microphone")}</DropdownMenuLabel>
                                <DropdownMenuSeparator className="bg-zinc-700" />
                                {audioDevices.length === 0 ? (
                                    <DropdownMenuItem disabled className="text-zinc-500">
                                        {t("room.noMicrophone")}
                                    </DropdownMenuItem>
                                ) : (
                                    audioDevices.map((device) => (
                                        <DropdownMenuItem
                                            key={device.deviceId}
                                            onClick={() => switchDevice(onSwitchAudioDevice, device.deviceId)}
                                            className="hover:bg-zinc-800 cursor-pointer gap-2"
                                        >
                                            <Check
                                                className={`size-3.5 ${device.deviceId === activeAudioDeviceId ? "opacity-100" : "opacity-0"}`}
                                            />
                                            {device.label || t("room.microphoneFallback", { id: device.deviceId.slice(0, 8) })}
                                        </DropdownMenuItem>
                                    ))
                                )}
                            </DropdownMenuContent>
                        </DropdownMenu>
                    </div>

                    <div className="flex rounded-full overflow-hidden">
                        <Button
                            variant="secondary"
                            size="lg"
                            onClick={toggleCamera}
                            className={`rounded-l-full rounded-r-none px-4 border-r border-zinc-600 ${cameraEnabled
                                ? "bg-zinc-800 hover:bg-zinc-700 text-white"
                                : "bg-red-900/80 hover:bg-red-900 text-red-300"
                                }`}
                        >
                            {cameraEnabled ? <Video className="size-5" /> : <VideoOff className="size-5" />}
                        </Button>
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button
                                    variant="secondary"
                                    size="lg"
                                    className={`rounded-l-none rounded-r-full px-2 ${cameraEnabled
                                        ? "bg-zinc-800 hover:bg-zinc-700 text-white"
                                        : "bg-red-900/80 hover:bg-red-900 text-red-300"
                                        }`}
                                >
                                    <ChevronUp className="size-3.5" />
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent
                                side="top"
                                className="bg-zinc-900 border-zinc-700 text-white min-w-52"
                            >
                                <DropdownMenuLabel className="text-zinc-400">{t("room.camera")}</DropdownMenuLabel>
                                <DropdownMenuSeparator className="bg-zinc-700" />
                                {videoDevices.length === 0 ? (
                                    <DropdownMenuItem disabled className="text-zinc-500">
                                        {t("room.noCamera")}
                                    </DropdownMenuItem>
                                ) : (
                                    videoDevices.map((device) => (
                                        <DropdownMenuItem
                                            key={device.deviceId}
                                            onClick={() => switchDevice(onSwitchVideoDevice, device.deviceId)}
                                            className="hover:bg-zinc-800 cursor-pointer gap-2"
                                        >
                                            <Check
                                                className={`size-3.5 ${device.deviceId === activeVideoDeviceId ? "opacity-100" : "opacity-0"}`}
                                            />
                                            {device.label || t("room.cameraFallback", { id: device.deviceId.slice(0, 8) })}
                                        </DropdownMenuItem>
                                    ))
                                )}
                            </DropdownMenuContent>
                        </DropdownMenu>
                    </div>

                    {isPsychologist && canShareScreen() && (
                        <Button
                            variant="secondary"
                            size="lg"
                            aria-label={isSharingScreen ? t("room.stopSharingScreen") : t("room.shareScreen")}
                            aria-pressed={isSharingScreen}
                            title={isSharingScreen ? t("room.stopSharingScreen") : t("room.shareScreen")}
                            disabled={status !== "active" && !isSharingScreen}
                            onClick={toggleScreenShare}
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
                            aria-label={board.open ? t("room.closeBoard") : t("room.openBoard")}
                            aria-pressed={board.open}
                            title={board.open ? t("room.closeBoard") : t("room.openBoard")}
                            disabled={status !== "active"}
                            onClick={() => board.setOpen(!board.open)}
                            className={cn(
                                "rounded-full px-4",
                                board.open ? "bg-primary hover:bg-primary/90 text-primary-foreground" : controlClass
                            )}
                        >
                            <PenLine className="size-5" />
                        </Button>
                    )}

                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button
                                variant="secondary"
                                size="lg"
                                aria-label={t("room.layout")}
                                title={t("room.layout")}
                                className={cn("rounded-full px-4", controlClass)}
                            >
                                <LayoutGrid className="size-5" />
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent side="top" className="bg-zinc-900 border-zinc-700 text-white min-w-52">
                            <DropdownMenuLabel className="text-zinc-400">{t("room.layout")}</DropdownMenuLabel>
                            <DropdownMenuSeparator className="bg-zinc-700" />
                            <DropdownMenuItem
                                onClick={() => updateSelfViewPrefs({ layout: "spotlight" })}
                                className="hover:bg-zinc-800 cursor-pointer gap-2"
                            >
                                <Check className={cn("size-3.5", sideBySide ? "opacity-0" : "opacity-100")} />
                                {t("room.spotlight")}
                            </DropdownMenuItem>
                            <DropdownMenuItem
                                onClick={() => updateSelfViewPrefs({ layout: "side-by-side" })}
                                className="hover:bg-zinc-800 cursor-pointer gap-2"
                            >
                                <Check className={cn("size-3.5", sideBySide ? "opacity-100" : "opacity-0")} />
                                <Columns2 className="size-3.5" />
                                {t("room.sideBySide")}
                            </DropdownMenuItem>
                            <DropdownMenuSeparator className="bg-zinc-700" />
                            <DropdownMenuLabel className="text-zinc-400">{t("selfView.title")}</DropdownMenuLabel>
                            {(Object.keys(SIZE_PRESETS) as SizePreset[]).map((preset) => (
                                <DropdownMenuItem
                                    key={preset}
                                    disabled={sideBySide}
                                    onClick={() =>
                                        updateSelfViewPrefs({ width: SIZE_PRESETS[preset], minimized: false })
                                    }
                                    className="hover:bg-zinc-800 cursor-pointer gap-2"
                                >
                                    <Check
                                        className={cn(
                                            "size-3.5",
                                            selfViewPrefs.width === SIZE_PRESETS[preset] ? "opacity-100" : "opacity-0"
                                        )}
                                    />
                                    {t(SIZE_LABEL_KEYS[preset])}
                                </DropdownMenuItem>
                            ))}
                        </DropdownMenuContent>
                    </DropdownMenu>

                    <Button
                        variant="secondary"
                        size="lg"
                        aria-label={chat.unread > 0 ? t("chat.unread", { count: chat.unread }) : t("chat.button")}
                        aria-pressed={chatOpen}
                        title={t("chat.button")}
                        onClick={() => setChatOpen((open) => !open)}
                        className={cn(
                            "relative rounded-full px-4",
                            chatOpen ? "bg-primary hover:bg-primary/90 text-primary-foreground" : controlClass
                        )}
                    >
                        <MessageSquare className="size-5" />
                        {chat.unread > 0 && (
                            <span
                                aria-hidden="true"
                                className="absolute -top-1 -right-1 flex min-w-5 h-5 items-center justify-center rounded-full bg-red-500 px-1 text-[11px] font-semibold text-white"
                            >
                                {chat.unread > 9 ? "9+" : chat.unread}
                            </span>
                        )}
                    </Button>

                    <Button
                        variant="secondary"
                        size="lg"
                        aria-label={isFullscreen ? t("room.exitFullscreen") : t("room.fullscreen")}
                        title={isFullscreen ? t("room.exitFullscreen") : t("room.fullscreen")}
                        onClick={toggleFullscreen}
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
