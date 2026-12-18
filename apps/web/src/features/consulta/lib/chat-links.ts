import { isHttpUrl } from "@/utils/safe-url";

export type ChatSegment = { kind: "text"; value: string } | { kind: "link"; value: string; href: string };

const URL_PATTERN = /\b(?:https?:\/\/|www\.)[^\s<>"']+/gi;
const TRAILING_PUNCTUATION = /[.,;:!?)\]}]+$/;

export function splitChatLinks(text: string): ChatSegment[] {
    const segments: ChatSegment[] = [];
    let cursor = 0;

    for (const match of text.matchAll(URL_PATTERN)) {
        const start = match.index ?? 0;
        const raw = match[0];
        const trailing = raw.match(TRAILING_PUNCTUATION)?.[0] ?? "";
        const value = trailing ? raw.slice(0, -trailing.length) : raw;
        const href = value.toLowerCase().startsWith("www.") ? `https://${value}` : value;
        if (!isHttpUrl(href)) continue;

        if (start > cursor) segments.push({ kind: "text", value: text.slice(cursor, start) });
        segments.push({ kind: "link", value, href });
        cursor = start + value.length;
    }

    if (cursor < text.length) segments.push({ kind: "text", value: text.slice(cursor) });
    return segments;
}
