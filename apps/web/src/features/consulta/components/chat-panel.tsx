import { Lock, SendHorizontal, X } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { dateFormat } from "@/i18n/format";
import { CHAT_MAX_LENGTH } from "../lib/call-protocol";
import { splitChatLinks } from "../lib/chat-links";
import type { ChatMessage } from "../hooks/use-call-chat";

interface ChatPanelProps {
    messages: ChatMessage[];
    canSend: boolean;
    onSend: (text: string) => boolean;
    onClose: () => void;
}

function MessageText({ text }: { text: string }) {
    return (
        <>
            {splitChatLinks(text).map((segment, index) =>
                segment.kind === "link" ? (
                    <a
                        key={index}
                        href={segment.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="underline underline-offset-2 break-all"
                    >
                        {segment.value}
                    </a>
                ) : (
                    <span key={index}>{segment.value}</span>
                )
            )}
        </>
    );
}

export function ChatPanel({ messages, canSend, onSend, onClose }: ChatPanelProps) {
    const { t } = useTranslation("consulta");
    const timeFormatter = dateFormat({ hour: "2-digit", minute: "2-digit" });
    const [draft, setDraft] = useState("");
    const listRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        inputRef.current?.focus();
    }, []);

    useEffect(() => {
        const list = listRef.current;
        if (list) list.scrollTop = list.scrollHeight;
    }, [messages.length]);

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();
        if (onSend(draft)) setDraft("");
    };

    return (
        <aside
            aria-label={t("chat.label")}
            className="absolute z-30 inset-x-0 bottom-0 flex h-[60%] flex-col rounded-t-2xl border-t border-zinc-700 bg-zinc-900 text-white shadow-2xl md:inset-x-auto md:inset-y-0 md:right-0 md:h-auto md:w-80 md:rounded-none md:border-t-0 md:border-l"
        >
            <div className="flex items-center justify-between px-4 py-3 border-b border-zinc-800">
                <h2 className="text-sm font-semibold">{t("chat.title")}</h2>
                <Button
                    variant="ghost"
                    size="icon"
                    aria-label={t("chat.close")}
                    onClick={onClose}
                    className="size-8 text-zinc-300 hover:bg-zinc-800 hover:text-white"
                >
                    <X className="size-4" />
                </Button>
            </div>

            <p className="flex items-start gap-2 px-4 py-2 text-xs text-zinc-400 bg-zinc-950/40">
                <Lock className="size-3.5 mt-0.5 shrink-0" />
                {t("chat.notSaved")}
            </p>

            <div ref={listRef} className="flex-1 overflow-y-auto px-4 py-3 space-y-2">
                {messages.length === 0 ? (
                    <p className="text-center text-xs text-zinc-500 pt-6">{t("chat.empty")}</p>
                ) : (
                    messages.map((message) => (
                        <div key={message.id} className={message.mine ? "flex justify-end" : "flex justify-start"}>
                            <div
                                className={`max-w-[85%] rounded-2xl px-3 py-2 text-sm whitespace-pre-wrap break-words ${message.mine ? "bg-primary text-primary-foreground rounded-br-sm" : "bg-zinc-800 text-white rounded-bl-sm"
                                    }`}
                            >
                                <MessageText text={message.text} />
                                <span className="block mt-1 text-[10px] opacity-70 text-right">
                                    {timeFormatter.format(message.at)}
                                </span>
                            </div>
                        </div>
                    ))
                )}
            </div>

            <form onSubmit={handleSubmit} className="flex items-center gap-2 border-t border-zinc-800 p-3">
                <Input
                    ref={inputRef}
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    maxLength={CHAT_MAX_LENGTH}
                    disabled={!canSend}
                    placeholder={canSend ? t("chat.placeholder") : t("chat.connecting")}
                    aria-label={t("chat.message")}
                    className="bg-zinc-800 border-zinc-700 text-white placeholder:text-zinc-500"
                />
                <Button type="submit" size="icon" aria-label={t("chat.send")} disabled={!canSend || !draft.trim()}>
                    <SendHorizontal className="size-4" />
                </Button>
            </form>
        </aside>
    );
}
