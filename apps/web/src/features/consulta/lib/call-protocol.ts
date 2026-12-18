import { MAX_VIEW_ASPECT, MIN_VIEW_ASPECT, type VideoFit } from "./framing";

export const CHAT_MAX_LENGTH = 2000;
export const STROKE_MAX_POINTS = 200;

export const BOARD_COLORS = ["#18181b", "#dc2626", "#2563eb", "#16a34a"] as const;
export type BoardColor = (typeof BOARD_COLORS)[number];
export type BoardTool = "pen" | "eraser";
export type BoardPoint = [number, number];

export type ChannelMessage =
    | { t: "chat"; id: string; text: string }
    | { t: "board"; open: boolean }
    | { t: "stroke"; id: string; tool: BoardTool; color: BoardColor; points: BoardPoint[] }
    | { t: "clear" }
    | { t: "screen"; active: boolean }
    | { t: "bye" }
    | { t: "view"; aspect: number; fit: VideoFit };

const ID_PATTERN = /^[A-Za-z0-9-]{1,64}$/;

export function makeMessageId() {
    return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

function clampUnit(value: number) {
    return Math.min(1, Math.max(0, value));
}

export function roundPoint(x: number, y: number): BoardPoint {
    return [Math.round(clampUnit(x) * 10000) / 10000, Math.round(clampUnit(y) * 10000) / 10000];
}

function parsePoints(value: unknown): BoardPoint[] | null {
    if (!Array.isArray(value) || value.length === 0 || value.length > STROKE_MAX_POINTS) return null;
    const points: BoardPoint[] = [];
    for (const item of value) {
        if (!Array.isArray(item) || item.length !== 2) return null;
        const [x, y] = item;
        if (typeof x !== "number" || typeof y !== "number" || !Number.isFinite(x) || !Number.isFinite(y)) return null;
        points.push(roundPoint(x, y));
    }
    return points;
}

export function parseChannelMessage(raw: unknown): ChannelMessage | null {
    if (typeof raw !== "string" || raw.length > 64_000) return null;
    let data: unknown;
    try {
        data = JSON.parse(raw);
    } catch {
        return null;
    }
    if (!isRecord(data)) return null;

    switch (data.t) {
        case "chat": {
            const { id, text } = data;
            if (typeof id !== "string" || !ID_PATTERN.test(id)) return null;
            if (typeof text !== "string") return null;
            const trimmed = text.trim().slice(0, CHAT_MAX_LENGTH);
            if (!trimmed) return null;
            return { t: "chat", id, text: trimmed };
        }
        case "board":
            return typeof data.open === "boolean" ? { t: "board", open: data.open } : null;
        case "screen":
            return typeof data.active === "boolean" ? { t: "screen", active: data.active } : null;
        case "clear":
            return { t: "clear" };
        case "bye":
            return { t: "bye" };
        case "view": {
            const { aspect, fit } = data;
            if (typeof aspect !== "number" || !Number.isFinite(aspect)) return null;
            if (aspect < MIN_VIEW_ASPECT || aspect > MAX_VIEW_ASPECT) return null;
            if (fit !== "cover" && fit !== "contain") return null;
            return { t: "view", aspect: Math.round(aspect * 1000) / 1000, fit };
        }
        case "stroke": {
            const { id, tool, color } = data;
            if (typeof id !== "string" || !ID_PATTERN.test(id)) return null;
            if (tool !== "pen" && tool !== "eraser") return null;
            if (!BOARD_COLORS.includes(color as BoardColor)) return null;
            const points = parsePoints(data.points);
            if (!points) return null;
            return { t: "stroke", id, tool, color: color as BoardColor, points };
        }
        default:
            return null;
    }
}

export function chunkPoints(points: BoardPoint[], size = STROKE_MAX_POINTS): BoardPoint[][] {
    const chunks: BoardPoint[][] = [];
    for (let i = 0; i < points.length; i += size) chunks.push(points.slice(i, i + size));
    return chunks;
}
