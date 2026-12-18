export type VideoFit = "cover" | "contain";

export interface FrameRect {
    left: number;
    top: number;
    width: number;
    height: number;
}

export const MIN_VIEW_ASPECT = 0.2;
export const MAX_VIEW_ASPECT = 5;
const RELEVANT_CROP = 0.9;

function shownFraction(sourceAspect: number, boxAspect: number) {
    return sourceAspect > boxAspect
        ? { x: boxAspect / sourceAspect, y: 1 }
        : { x: 1, y: sourceAspect / boxAspect };
}

export function visibleFrame(
    sourceAspect: number,
    ownBoxAspect: number,
    viewerAspect: number,
    viewerFit: VideoFit
): FrameRect | null {
    if (viewerFit !== "cover") return null;
    if (![sourceAspect, ownBoxAspect, viewerAspect].every((n) => Number.isFinite(n) && n > 0)) return null;

    const viewer = shownFraction(sourceAspect, viewerAspect);
    if (viewer.x * viewer.y >= RELEVANT_CROP) return null;

    const own = shownFraction(sourceAspect, ownBoxAspect);
    const width = Math.min(1, viewer.x / own.x);
    const height = Math.min(1, viewer.y / own.y);
    if (width >= 0.99 && height >= 0.99) return null;
    return { left: (1 - width) / 2, top: (1 - height) / 2, width, height };
}

export function sameView(a: { aspect: number; fit: VideoFit } | null, b: { aspect: number; fit: VideoFit }) {
    return !!a && a.fit === b.fit && Math.abs(a.aspect - b.aspect) / b.aspect < 0.02;
}
