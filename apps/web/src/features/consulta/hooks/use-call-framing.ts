import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { sameView, visibleFrame, type VideoFit } from "../lib/framing";
import { useElementAspect } from "./use-element-aspect";
import type { CallChannel } from "./use-webrtc-call";

const SELF_VIEW_ASPECT = 16 / 9;

type PeerView = { aspect: number; fit: VideoFit };

function trackAspect(stream: MediaStream | null) {
    const settings = stream?.getVideoTracks()[0]?.getSettings();
    if (settings?.aspectRatio) return settings.aspectRatio;
    if (settings?.width && settings?.height) return settings.width / settings.height;
    return SELF_VIEW_ASPECT;
}

interface CallFramingOptions {
    channel: CallChannel;
    localStream: MediaStream | null;
    localVideoRef: RefObject<HTMLVideoElement | null>;
    mainVideo: HTMLVideoElement | null;
    mainFit: VideoFit;
    showSwapped: boolean;
    sideBySide: boolean;
    guideEnabled: boolean;
}

export function useCallFraming({
    channel,
    localStream,
    localVideoRef,
    mainVideo,
    mainFit,
    showSwapped,
    sideBySide,
    guideEnabled,
}: CallFramingOptions) {
    const { open: channelOpen, send: sendChannel, subscribe } = channel;
    const [peerView, setPeerView] = useState<PeerView | null>(null);
    const [sideLocalCell, setSideLocalCell] = useState<HTMLDivElement | null>(null);
    const [ownVideoAspect, setOwnVideoAspect] = useState<number | null>(null);
    const lastSentViewRef = useRef<PeerView | null>(null);
    const mainAspect = useElementAspect(mainVideo);
    const sideLocalAspect = useElementAspect(sideLocalCell);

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
    const showGuide = guideEnabled && peerView !== null;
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
    }, [localVideoRef, showSwapped, sideBySide, localStream]);

    return { selfFrame, sideFrame, setSideLocalCell };
}
