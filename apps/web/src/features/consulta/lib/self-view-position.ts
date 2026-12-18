export type Corner = "top-left" | "top-right" | "bottom-left" | "bottom-right";
export type CallLayout = "spotlight" | "side-by-side";
export type SizePreset = "small" | "medium" | "large";

export interface SelfViewPrefs {
    corner: Corner;
    minimized: boolean;
    width: number;
    layout: CallLayout;
}

export const SELF_VIEW_STORAGE_KEY = "calendia:consulta:self-view";
export const SELF_VIEW_MIN_WIDTH = 112;
export const SELF_VIEW_MAX_WIDTH = 480;
export const SELF_VIEW_MAX_STAGE_FRACTION = 0.45;
export const SIZE_PRESETS: Record<SizePreset, number> = { small: 128, medium: 192, large: 320 };
export const DEFAULT_SELF_VIEW: SelfViewPrefs = {
    corner: "bottom-right",
    minimized: false,
    width: 144,
    layout: "spotlight",
};
export const DRAG_THRESHOLD_PX = 6;

const CORNERS: Corner[] = ["top-left", "top-right", "bottom-left", "bottom-right"];
const LAYOUTS: CallLayout[] = ["spotlight", "side-by-side"];
const VIDEO_ASPECT = 16 / 9;

export function nearestCorner(centerX: number, centerY: number, width: number, height: number): Corner {
    const vertical = centerY < height / 2 ? "top" : "bottom";
    const horizontal = centerX < width / 2 ? "left" : "right";
    return `${vertical}-${horizontal}`;
}

export function isDrag(dx: number, dy: number) {
    return Math.hypot(dx, dy) >= DRAG_THRESHOLD_PX;
}

export function clampWidth(width: number) {
    if (!Number.isFinite(width)) return DEFAULT_SELF_VIEW.width;
    return Math.round(Math.min(SELF_VIEW_MAX_WIDTH, Math.max(SELF_VIEW_MIN_WIDTH, width)));
}

export function fitWidthToStage(width: number, stageWidth: number) {
    if (stageWidth <= 0) return width;
    return Math.max(SELF_VIEW_MIN_WIDTH, Math.min(width, Math.floor(stageWidth * SELF_VIEW_MAX_STAGE_FRACTION)));
}

export function resizedWidth(startWidth: number, corner: Corner, dx: number, dy: number) {
    const grow = (value: number, anchoredAtPositiveSide: boolean) => (anchoredAtPositiveSide ? -value : value);
    const byX = grow(dx, corner.endsWith("right"));
    const byY = grow(dy, corner.startsWith("bottom")) * VIDEO_ASPECT;
    const delta = Math.abs(byX) >= Math.abs(byY) ? byX : byY;
    return clampWidth(startWidth + delta);
}

export function parseSelfViewPrefs(raw: string | null): SelfViewPrefs {
    if (!raw) return DEFAULT_SELF_VIEW;
    try {
        const data = JSON.parse(raw) as Partial<SelfViewPrefs>;
        return {
            corner: CORNERS.includes(data.corner as Corner) ? (data.corner as Corner) : DEFAULT_SELF_VIEW.corner,
            minimized: typeof data.minimized === "boolean" ? data.minimized : DEFAULT_SELF_VIEW.minimized,
            width: typeof data.width === "number" ? clampWidth(data.width) : DEFAULT_SELF_VIEW.width,
            layout: LAYOUTS.includes(data.layout as CallLayout) ? (data.layout as CallLayout) : DEFAULT_SELF_VIEW.layout,
        };
    } catch {
        return DEFAULT_SELF_VIEW;
    }
}

export function loadSelfViewPrefs(): SelfViewPrefs {
    try {
        return parseSelfViewPrefs(localStorage.getItem(SELF_VIEW_STORAGE_KEY));
    } catch {
        return DEFAULT_SELF_VIEW;
    }
}

export function saveSelfViewPrefs(prefs: SelfViewPrefs) {
    try {
        localStorage.setItem(SELF_VIEW_STORAGE_KEY, JSON.stringify(prefs));
    } catch {
        return;
    }
}
