import { useRef, useState, useCallback, useEffect, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { logger } from "@/lib/logger";
import {
    createCaptureController,
    getDocumentPictureInPicture,
    type CaptureControllerLike,
} from "../lib/browser-apis";
import { parseChannelMessage, type ChannelMessage } from "../lib/call-protocol";

export type CallStatus = "idle" | "connecting" | "waiting" | "active" | "ended" | "error";

type CallErrorKey = "errors.media" | "errors.signaling" | "errors.server";

export type MediaInputKind = "audioinput" | "videoinput";

export type ChannelListener = (message: ChannelMessage) => void;

export interface CallChannel {
    open: boolean;
    send: (message: ChannelMessage) => boolean;
    subscribe: (listener: ChannelListener) => () => void;
}

const CHANNEL_LABEL = "consulta";
const KEEPALIVE_MS = 25_000;
const BYE_FLUSH_MS = 500;
const PEER_LEFT_GRACE_MS = 10_000;
const ICE_MAX_AGE_MS = 60 * 60 * 1000;

export type ScreenShareResult = "started" | "browser-tab" | "unavailable";
export type ScreenSurface = "window" | "monitor";

function screenShareOptions(surface: ScreenSurface, controller: CaptureControllerLike | undefined) {
    return {
        video: { displaySurface: surface, width: { max: 1920 }, height: { max: 1080 }, frameRate: { max: 15 } },
        audio: false,
        selfBrowserSurface: "exclude",
        surfaceSwitching: "exclude",
        monitorTypeSurfaces: "include",
        ...(controller ? { controller } : {}),
    } as DisplayMediaStreamOptions;
}

function isBrowserTab(track: MediaStreamTrack) {
    return track.getSettings().displaySurface === "browser";
}

interface Options {
    sessionId: string;
    role: "psychologist" | "patient";
    joinToken: string;
    iceServers?: RTCIceServer[] | null;
    fetchIceServers?: () => Promise<RTCIceServer[] | undefined>;
}

const DEFAULT_ICE: RTCIceServer[] = [{ urls: "stun:stun.l.google.com:19302" }];

const WS_BASE =
    (import.meta.env.VITE_WS_URL as string | undefined) ||
    (import.meta.env.VITE_API_URL as string | undefined) ||
    (typeof window !== "undefined" ? window.location.origin : "http://localhost:3001");

function getWsUrl(sessionId: string): string {
    return `${WS_BASE.replace(/^http/, "ws")}/ws/signaling/${sessionId}`;
}

export function useWebRtcCall({ sessionId, role, joinToken, iceServers: iceServersOption, fetchIceServers }: Options) {
    const { t } = useTranslation("consulta");
    const iceServers = iceServersOption ?? DEFAULT_ICE;
    const [localStream, setLocalStream] = useState<MediaStream | null>(null);
    const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
    const [status, setStatus] = useState<CallStatus>("idle");
    const [errorKey, setErrorKey] = useState<CallErrorKey | undefined>();
    const [channelOpen, setChannelOpen] = useState(false);
    const [isSharingScreen, setIsSharingScreen] = useState(false);
    const [screenStream, setScreenStream] = useState<MediaStream | null>(null);
    const [remoteSharingScreen, setRemoteSharingScreen] = useState(false);

    const wsRef = useRef<WebSocket | null>(null);
    const pcRef = useRef<RTCPeerConnection | null>(null);
    const localStreamRef = useRef<MediaStream | null>(null);
    const statusRef = useRef<CallStatus>("idle");
    const iceCandidateQueue = useRef<RTCIceCandidateInit[]>([]);
    const remoteDescriptionSet = useRef(false);
    const channelRef = useRef<RTCDataChannel | null>(null);
    const listenersRef = useRef(new Set<ChannelListener>());
    const screenTrackRef = useRef<MediaStreamTrack | null>(null);

    function updateStatus(s: CallStatus) {
        statusRef.current = s;
        setStatus(s);
    }

    const isPeerAlive = useCallback(() => {
        const state = pcRef.current?.connectionState;
        return remoteDescriptionSet.current && !!state && state !== "failed" && state !== "closed";
    }, []);

    const sendWs = useCallback((data: object) => {
        if (wsRef.current?.readyState === WebSocket.OPEN) {
            wsRef.current.send(JSON.stringify(data));
        }
    }, []);

    const sendMessage = useCallback((message: ChannelMessage) => {
        const channel = channelRef.current;
        if (channel?.readyState !== "open") return false;
        channel.send(JSON.stringify(message));
        return true;
    }, []);

    const subscribe = useCallback((listener: ChannelListener) => {
        listenersRef.current.add(listener);
        return () => {
            listenersRef.current.delete(listener);
        };
    }, []);

    const closeChannel = useCallback(() => {
        const channel = channelRef.current;
        channelRef.current = null;
        if (channel) {
            channel.onopen = null;
            channel.onclose = null;
            channel.onmessage = null;
            channel.close();
        }
        setChannelOpen(false);
        setRemoteSharingScreen(false);
    }, []);

    const stopScreenTrack = useCallback(() => {
        const track = screenTrackRef.current;
        screenTrackRef.current = null;
        if (track) {
            track.onended = null;
            track.stop();
        }
        setIsSharingScreen(false);
        setScreenStream(null);
    }, []);

    const stopLocalTracks = useCallback(() => {
        stopScreenTrack();
        localStreamRef.current?.getTracks().forEach((t) => t.stop());
        localStreamRef.current = null;
        setLocalStream(null);
    }, [stopScreenTrack]);

    const releasePeer = useCallback((delayMs = 0) => {
        const pc = pcRef.current;
        pcRef.current = null;
        if (!pc) return;
        pc.ontrack = null;
        pc.ondatachannel = null;
        pc.onicecandidate = null;
        pc.onconnectionstatechange = null;
        if (delayMs > 0) setTimeout(() => pc.close(), delayMs);
        else pc.close();
    }, []);

    const sayBye = useCallback(() => {
        sendMessage({ t: "bye" });
        sendWs({ type: "bye" });
    }, [sendMessage, sendWs]);

    const handlePeerBye = useCallback(() => {
        if (pcRef.current === null && statusRef.current !== "active") return;
        stopScreenTrack();
        closeChannel();
        releasePeer();
        setRemoteStream(null);
        if (role === "psychologist") {
            updateStatus("waiting");
            return;
        }
        const ws = wsRef.current;
        wsRef.current = null;
        ws?.close();
        stopLocalTracks();
        updateStatus("ended");
    }, [role, stopScreenTrack, stopLocalTracks, closeChannel, releasePeer]);

    const attachChannel = useCallback((channel: RTCDataChannel) => {
        channelRef.current = channel;
        channel.onopen = () => {
            setChannelOpen(true);
            if (screenTrackRef.current) channel.send(JSON.stringify({ t: "screen", active: true }));
        };
        channel.onclose = () => {
            if (channelRef.current !== channel) return;
            setChannelOpen(false);
            setRemoteSharingScreen(false);
        };
        channel.onmessage = (e: MessageEvent) => {
            const message = parseChannelMessage(e.data);
            if (!message) return;
            if (message.t === "bye") {
                handlePeerBye();
                return;
            }
            if (message.t === "screen") setRemoteSharingScreen(message.active);
            listenersRef.current.forEach((listener) => listener(message));
        };
    }, [handlePeerBye]);

    const endCall = useCallback(() => {
        sayBye();
        stopLocalTracks();
        closeChannel();
        releasePeer(BYE_FLUSH_MS);
        wsRef.current?.close();
        wsRef.current = null;
        setRemoteStream(null);
        updateStatus("ended");
    }, [sayBye, stopLocalTracks, closeChannel, releasePeer]);

    const startCall = useCallback(async (freshIceServers?: RTCIceServer[]) => {
        const current = statusRef.current;
        if (current === "connecting" || current === "waiting" || current === "active") return;
        closeChannel();
        pcRef.current?.close();
        pcRef.current = null;
        wsRef.current?.close();
        wsRef.current = null;
        updateStatus("connecting");
        setErrorKey(undefined);
        iceCandidateQueue.current = [];
        remoteDescriptionSet.current = false;

        let stream: MediaStream;
        try {
            stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
        } catch {
            updateStatus("error");
            setErrorKey("errors.media");
            return;
        }

        localStreamRef.current = stream;
        setLocalStream(stream);

        let currentIce = freshIceServers ?? iceServers;
        let iceFetchedAt = Date.now();

        const createPeer = () => {
            const peer = new RTCPeerConnection({ iceServers: currentIce });
            pcRef.current = peer;

            const media = localStreamRef.current ?? stream;
            media.getTracks().forEach((t) => {
                const sender = peer.addTrack(t, media);
                if (t.kind === "video" && screenTrackRef.current) {
                    sender.replaceTrack(screenTrackRef.current).catch((err) =>
                        logger.error("Erro ao retomar o compartilhamento de tela", err)
                    );
                }
            });

            peer.ontrack = (e) => {
                if (e.streams?.[0]) setRemoteStream(e.streams[0]);
            };

            if (role === "psychologist") {
                attachChannel(peer.createDataChannel(CHANNEL_LABEL, { ordered: true }));
            } else {
                peer.ondatachannel = (e) => {
                    if (e.channel.label === CHANNEL_LABEL) attachChannel(e.channel);
                };
            }

            peer.onicecandidate = (e) => {
                if (e.candidate) sendWs({ type: "ice", candidate: e.candidate });
            };

            peer.onconnectionstatechange = () => {
                if (pcRef.current !== peer) return;
                if (peer.connectionState === "connected") updateStatus("active");
                if (["failed", "closed"].includes(peer.connectionState)) {
                    stopLocalTracks();
                    closeChannel();
                    setRemoteStream(null);
                    pcRef.current = null;
                    updateStatus("ended");
                }
            };

            return peer;
        };

        const ensureLocalStream = async () => {
            const current = localStreamRef.current;
            if (current && current.getTracks().every((t) => t.readyState === "live")) return;
            const fresh = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
            localStreamRef.current = fresh;
            setLocalStream(fresh);
        };

        let pc = createPeer();

        const replacePeer = async () => {
            closeChannel();
            if (pcRef.current === pc) releasePeer();
            else pc.close();
            remoteDescriptionSet.current = false;
            iceCandidateQueue.current = [];
            setRemoteStream(null);
            await ensureLocalStream();
            pc = createPeer();
        };

        const refreshIce = async () => {
            if (!fetchIceServers || Date.now() - iceFetchedAt < ICE_MAX_AGE_MS) return;
            const fresh = await fetchIceServers();
            if (!fresh) return;
            currentIce = fresh;
            iceFetchedAt = Date.now();
            pc.setConfiguration({ iceServers: fresh });
        };

        const ws = new WebSocket(getWsUrl(sessionId));
        wsRef.current = ws;

        let keepalive: ReturnType<typeof setInterval> | null = null;
        const stopKeepalive = () => {
            if (keepalive !== null) clearInterval(keepalive);
            keepalive = null;
        };

        ws.onopen = () => {
            if (role === "psychologist") {
                sendWs({ type: "join", role: "psychologist", wsAuthToken: joinToken });
            } else {
                sendWs({ type: "join", role: "patient", token: joinToken });
            }
            updateStatus("waiting");
            stopKeepalive();
            keepalive = setInterval(() => {
                if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ type: "ping" }));
            }, KEEPALIVE_MS);
        };

        const handleSignal = async (e: MessageEvent) => {
            const msg = JSON.parse(e.data as string) as { type: string; [k: string]: unknown };

            if (msg.type === "ready" && role === "psychologist") {
                if (remoteDescriptionSet.current || pcRef.current !== pc) await replacePeer();
                const offer = await pc.createOffer();
                await pc.setLocalDescription(offer);
                sendWs({ type: "offer", sdp: pc.localDescription });
            }

            if (msg.type === "offer" && role === "patient") {
                if (remoteDescriptionSet.current || pcRef.current !== pc) await replacePeer();
                await refreshIce();
                await pc.setRemoteDescription(new RTCSessionDescription(msg.sdp as RTCSessionDescriptionInit));
                remoteDescriptionSet.current = true;
                for (const c of iceCandidateQueue.current) {
                    await pc.addIceCandidate(new RTCIceCandidate(c)).catch(() => null);
                }
                iceCandidateQueue.current = [];
                const answer = await pc.createAnswer();
                await pc.setLocalDescription(answer);
                sendWs({ type: "answer", sdp: pc.localDescription });
            }

            if (msg.type === "answer") {
                await pc.setRemoteDescription(new RTCSessionDescription(msg.sdp as RTCSessionDescriptionInit));
                remoteDescriptionSet.current = true;
                for (const c of iceCandidateQueue.current) {
                    await pc.addIceCandidate(new RTCIceCandidate(c)).catch(() => null);
                }
                iceCandidateQueue.current = [];
            }

            if (msg.type === "ice") {
                const candidate = msg.candidate as RTCIceCandidateInit;
                if (remoteDescriptionSet.current) {
                    await pc.addIceCandidate(new RTCIceCandidate(candidate)).catch(() => null);
                } else {
                    iceCandidateQueue.current.push(candidate);
                }
            }

            if (msg.type === "bye") {
                handlePeerBye();
            }

            if (msg.type === "peer_left") {
                if (!isPeerAlive()) {
                    handlePeerBye();
                    return;
                }
                const peerAtLeave = pcRef.current;
                setTimeout(() => {
                    if (pcRef.current === peerAtLeave && peerAtLeave?.connectionState !== "connected") {
                        handlePeerBye();
                    }
                }, PEER_LEFT_GRACE_MS);
            }
        };

        ws.onmessage = async (e: MessageEvent) => {
            try {
                await handleSignal(e);
            } catch (err) {
                logger.error("Erro na sinalização da chamada", err);
                updateStatus("error");
                setErrorKey("errors.signaling");
            }
        };

        ws.onerror = () => {
            stopKeepalive();
            if (wsRef.current !== ws) return;
            wsRef.current = null;
            if (isPeerAlive()) return;
            stopLocalTracks();
            closeChannel();
            pcRef.current?.close();
            pcRef.current = null;
            setRemoteStream(null);
            updateStatus("error");
            setErrorKey("errors.server");
        };

        ws.onclose = () => {
            stopKeepalive();
            if (wsRef.current !== ws) return;
            wsRef.current = null;
            if (isPeerAlive()) return;
            if (statusRef.current !== "ended" && statusRef.current !== "error") {
                updateStatus("ended");
            }
        };
    }, [
        sessionId,
        role,
        joinToken,
        iceServers,
        fetchIceServers,
        sendWs,
        isPeerAlive,
        handlePeerBye,
        releasePeer,
        stopLocalTracks,
        closeChannel,
        attachChannel,
    ]);

    const switchDevice = useCallback(async (kind: MediaInputKind, deviceId: string) => {
        const stream = localStreamRef.current;
        if (!stream) return;

        const isAudio = kind === "audioinput";
        const oldTrack = isAudio ? stream.getAudioTracks()[0] : stream.getVideoTracks()[0];
        if (oldTrack?.getSettings().deviceId === deviceId) return;

        const constraint = { deviceId: { exact: deviceId } };
        const newStream = await navigator.mediaDevices.getUserMedia(
            isAudio ? { audio: constraint } : { video: constraint }
        );
        const newTrack = isAudio ? newStream.getAudioTracks()[0] : newStream.getVideoTracks()[0];
        if (!newTrack) return;

        if (localStreamRef.current !== stream) {
            newTrack.stop();
            return;
        }

        newTrack.enabled = oldTrack?.enabled ?? true;

        const sharingScreen = !isAudio && screenTrackRef.current !== null;
        const sender = sharingScreen
            ? undefined
            : pcRef.current?.getSenders().find((s) => s.track?.kind === newTrack.kind);
        if (sender) {
            try {
                await sender.replaceTrack(newTrack);
            } catch (err) {
                newTrack.stop();
                throw err;
            }
        }

        const nextStream = new MediaStream([
            ...stream.getTracks().filter((t) => t !== oldTrack),
            newTrack,
        ]);
        oldTrack?.stop();
        localStreamRef.current = nextStream;
        setLocalStream(nextStream);
    }, []);

    const videoSender = useCallback(
        () => pcRef.current?.getTransceivers().find((t) => t.receiver.track.kind === "video")?.sender,
        []
    );

    const stopScreenShare = useCallback(async () => {
        if (!screenTrackRef.current) return;
        stopScreenTrack();
        sendMessage({ t: "screen", active: false });
        const cameraTrack = localStreamRef.current?.getVideoTracks()[0] ?? null;
        await videoSender()?.replaceTrack(cameraTrack);
    }, [stopScreenTrack, sendMessage, videoSender]);

    const startScreenShare = useCallback(async (surface: ScreenSurface = "window"): Promise<ScreenShareResult> => {
        if (role !== "psychologist" || screenTrackRef.current || !navigator.mediaDevices?.getDisplayMedia) {
            return "unavailable";
        }
        if (!videoSender()) return "unavailable";

        const controller = getDocumentPictureInPicture() ? createCaptureController() : undefined;
        const display = await navigator.mediaDevices.getDisplayMedia(screenShareOptions(surface, controller));
        const track = display.getVideoTracks()[0];
        if (controller && track?.getSettings().displaySurface === "window") {
            try {
                controller.setFocusBehavior("focus-capturing-application");
            } catch (err) {
                logger.error("Erro ao manter o foco na chamada", err);
            }
        }
        display.getAudioTracks().forEach((t) => t.stop());
        if (!track) return "unavailable";
        const sender = videoSender();
        if (!sender || statusRef.current !== "active") {
            track.stop();
            return "unavailable";
        }
        if (isBrowserTab(track)) {
            track.stop();
            return "browser-tab";
        }
        track.contentHint = "detail";

        try {
            await sender.replaceTrack(track);
        } catch (err) {
            track.stop();
            throw err;
        }
        screenTrackRef.current = track;
        track.onended = () => {
            stopScreenShare().catch((err) => logger.error("Erro ao parar o compartilhamento de tela", err));
        };
        setIsSharingScreen(true);
        setScreenStream(new MediaStream([track]));
        sendMessage({ t: "screen", active: true });
        return "started";
    }, [role, sendMessage, stopScreenShare, videoSender]);

    useEffect(() => {
        const handlePageHide = (e: PageTransitionEvent) => {
            if (!e.persisted) sayBye();
        };
        window.addEventListener("pagehide", handlePageHide);
        return () => window.removeEventListener("pagehide", handlePageHide);
    }, [sayBye]);

    useEffect(() => {
        return () => {
            sayBye();
            screenTrackRef.current?.stop();
            closeChannel();
            localStreamRef.current?.getTracks().forEach((t) => t.stop());
            releasePeer(BYE_FLUSH_MS);
            wsRef.current?.close();
        };
    }, [sayBye, closeChannel, releasePeer]);

    const channel = useMemo<CallChannel>(
        () => ({ open: channelOpen, send: sendMessage, subscribe }),
        [channelOpen, sendMessage, subscribe]
    );

    return {
        localStream,
        remoteStream,
        status,
        errorMessage: errorKey && t(errorKey),
        startCall,
        endCall,
        switchDevice,
        channel,
        isSharingScreen,
        screenStream,
        remoteSharingScreen,
        startScreenShare,
        stopScreenShare,
    };
}
