import { useCallback, useEffect, useRef, useState } from "react";
import { CHAT_MAX_LENGTH, makeMessageId } from "../lib/call-protocol";

export const CHAT_HISTORY_LIMIT = 500;

function appendMessage(current: ChatMessage[], message: ChatMessage) {
    const next = [...current, message];
    return next.length > CHAT_HISTORY_LIMIT ? next.slice(next.length - CHAT_HISTORY_LIMIT) : next;
}
import type { CallChannel } from "./use-webrtc-call";

export interface ChatMessage {
    id: string;
    text: string;
    at: number;
    mine: boolean;
}

export function useCallChat({ send: sendMessage, subscribe }: CallChannel, panelOpen: boolean, active: boolean) {
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [unread, setUnread] = useState(0);
    const [prevPanelOpen, setPrevPanelOpen] = useState(panelOpen);
    const [prevActive, setPrevActive] = useState(active);
    const panelOpenRef = useRef(panelOpen);
    const seenIdsRef = useRef(new Set<string>());

    if (prevPanelOpen !== panelOpen) {
        setPrevPanelOpen(panelOpen);
        if (panelOpen) setUnread(0);
    }

    if (prevActive !== active) {
        setPrevActive(active);
        if (!active) {
            setMessages([]);
            setUnread(0);
        }
    }

    useEffect(() => {
        panelOpenRef.current = panelOpen;
    }, [panelOpen]);

    useEffect(() => {
        if (!active) seenIdsRef.current.clear();
    }, [active]);

    useEffect(
        () =>
            subscribe((message) => {
                if (message.t !== "chat") return;
                if (seenIdsRef.current.has(message.id)) return;
                seenIdsRef.current.add(message.id);
                setMessages((current) =>
                    appendMessage(current, { id: message.id, text: message.text, at: Date.now(), mine: false })
                );
                if (!panelOpenRef.current) setUnread((n) => n + 1);
            }),
        [subscribe]
    );

    const send = useCallback(
        (text: string) => {
            const trimmed = text.trim().slice(0, CHAT_MAX_LENGTH);
            if (!trimmed) return false;
            const id = makeMessageId();
            if (!sendMessage({ t: "chat", id, text: trimmed })) return false;
            setMessages((current) => appendMessage(current, { id, text: trimmed, at: Date.now(), mine: true }));
            return true;
        },
        [sendMessage]
    );

    return { messages, unread, send };
}
