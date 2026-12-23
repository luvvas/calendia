import { ArrowLeftRight, Minus, Video } from "lucide-react";
import {
    useEffect,
    useRef,
    useState,
    type KeyboardEvent,
    type PointerEvent,
    type ReactNode,
    type RefObject,
} from "react";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";
import {
    fitWidthToStage,
    isDrag,
    nearestCorner,
    resizedWidth,
    type Corner,
    type SelfViewPrefs,
} from "../lib/self-view-position";

interface SelfViewProps {
    videoRef: RefObject<HTMLVideoElement | null>;
    muted: boolean;
    contain: boolean;
    prefs: SelfViewPrefs;
    onPrefsChange: (next: Partial<SelfViewPrefs>) => void;
    onSwap: () => void;
    onMinimize: () => void;
    guide?: ReactNode;
}

const CORNER_CLASSES: Record<Corner, string> = {
    "top-left": "top-14 left-4",
    "top-right": "top-14 right-4",
    "bottom-left": "bottom-24 left-4",
    "bottom-right": "bottom-24 right-4",
};

const HANDLE_CLASSES: Record<Corner, string> = {
    "top-left": "bottom-0 right-0 cursor-nwse-resize",
    "top-right": "bottom-0 left-0 cursor-nesw-resize",
    "bottom-left": "top-0 right-0 cursor-nesw-resize",
    "bottom-right": "top-0 left-0 cursor-nwse-resize",
};

interface PointerState {
    pointerId: number;
    startX: number;
    startY: number;
    active: boolean;
}

export function SelfView({
    videoRef,
    muted,
    contain,
    prefs,
    onPrefsChange,
    onSwap,
    onMinimize,
    guide,
}: SelfViewProps) {
    const { t } = useTranslation("consulta");
    const [offset, setOffset] = useState<{ x: number; y: number } | null>(null);
    const [liveWidth, setLiveWidth] = useState<number | null>(null);
    const [stageWidth, setStageWidth] = useState(0);
    const boxRef = useRef<HTMLDivElement>(null);
    const dragRef = useRef<PointerState | null>(null);
    const resizeRef = useRef<{ pointerId: number; startX: number; startY: number; startWidth: number } | null>(null);

    useEffect(() => {
        const stage = boxRef.current?.parentElement;
        if (!stage) return;
        const observer = new ResizeObserver(([entry]) => {
            if (entry) setStageWidth(entry.contentRect.width);
        });
        observer.observe(stage);
        return () => observer.disconnect();
    }, []);

    const width = fitWidthToStage(liveWidth ?? prefs.width, stageWidth);

    const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
        if (e.pointerType === "mouse" && e.button !== 0) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        dragRef.current = { pointerId: e.pointerId, startX: e.clientX, startY: e.clientY, active: false };
    };

    const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
        const drag = dragRef.current;
        if (!drag || drag.pointerId !== e.pointerId) return;
        const dx = e.clientX - drag.startX;
        const dy = e.clientY - drag.startY;
        if (!drag.active && !isDrag(dx, dy)) return;
        drag.active = true;
        setOffset({ x: dx, y: dy });
    };

    const handlePointerUp = (e: PointerEvent<HTMLDivElement>) => {
        const drag = dragRef.current;
        if (!drag || drag.pointerId !== e.pointerId) return;
        dragRef.current = null;

        if (!drag.active) {
            onSwap();
            return;
        }

        const box = boxRef.current;
        const stage = box?.parentElement;
        if (box && stage) {
            const rect = box.getBoundingClientRect();
            const stageRect = stage.getBoundingClientRect();
            onPrefsChange({
                corner: nearestCorner(
                    rect.left + rect.width / 2 - stageRect.left,
                    rect.top + rect.height / 2 - stageRect.top,
                    stageRect.width,
                    stageRect.height
                ),
            });
        }
        setOffset(null);
    };

    const handlePointerCancel = () => {
        dragRef.current = null;
        setOffset(null);
    };

    const handleResizeDown = (e: PointerEvent<HTMLDivElement>) => {
        e.stopPropagation();
        if (e.pointerType === "mouse" && e.button !== 0) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        resizeRef.current = { pointerId: e.pointerId, startX: e.clientX, startY: e.clientY, startWidth: width };
    };

    const handleResizeMove = (e: PointerEvent<HTMLDivElement>) => {
        e.stopPropagation();
        const resize = resizeRef.current;
        if (!resize || resize.pointerId !== e.pointerId) return;
        setLiveWidth(
            resizedWidth(resize.startWidth, prefs.corner, e.clientX - resize.startX, e.clientY - resize.startY)
        );
    };

    const handleResizeEnd = (e: PointerEvent<HTMLDivElement>) => {
        e.stopPropagation();
        const resize = resizeRef.current;
        if (!resize || resize.pointerId !== e.pointerId) return;
        resizeRef.current = null;
        if (e.type === "pointerup") {
            onPrefsChange({
                width: resizedWidth(resize.startWidth, prefs.corner, e.clientX - resize.startX, e.clientY - resize.startY),
            });
        }
        setLiveWidth(null);
    };

    const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
        if (e.target !== e.currentTarget) return;
        if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onSwap();
        }
    };

    const minimize = () => {
        onMinimize();
        onPrefsChange({ minimized: true });
    };

    return (
        <>
            <div
                ref={boxRef}
                role="button"
                tabIndex={0}
                aria-label={t("selfView.instructions")}
                data-corner={prefs.corner}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerCancel}
                onKeyDown={handleKeyDown}
                style={{
                    width,
                    transform: offset ? `translate(${offset.x}px, ${offset.y}px)` : undefined,
                }}
                className={cn(
                    "absolute z-20 aspect-video rounded-xl overflow-hidden border border-zinc-700 shadow-xl bg-zinc-900 group select-none touch-none",
                    offset ? "cursor-grabbing" : "cursor-grab",
                    CORNER_CLASSES[prefs.corner],
                    prefs.minimized && "hidden"
                )}
            >
                <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted={muted}
                    className={cn("pointer-events-none h-full w-full", contain ? "object-contain" : "object-cover")}
                />
                {guide}
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity">
                    <ArrowLeftRight className="size-5 text-white" />
                </div>
                <div
                    aria-hidden="true"
                    onPointerDown={handleResizeDown}
                    onPointerMove={handleResizeMove}
                    onPointerUp={handleResizeEnd}
                    onPointerCancel={handleResizeEnd}
                    className={cn(
                        "absolute flex size-7 items-center justify-center opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity",
                        HANDLE_CLASSES[prefs.corner]
                    )}
                >
                    <span className="size-2.5 rounded-sm border-2 border-white/80 bg-black/40" />
                </div>
                <button
                    type="button"
                    aria-label={t("selfView.minimize")}
                    onPointerDown={(e) => e.stopPropagation()}
                    onPointerUp={(e) => e.stopPropagation()}
                    onClick={minimize}
                    className={cn(
                        "absolute top-1 flex size-6 items-center justify-center rounded-full bg-black/60 text-white opacity-100 sm:opacity-0 sm:group-hover:opacity-100 focus-visible:opacity-100 transition-opacity",
                        prefs.corner === "bottom-left" ? "left-1" : "right-1"
                    )}
                >
                    <Minus className="size-3.5" />
                </button>
            </div>

            {prefs.minimized && (
                <button
                    type="button"
                    onClick={() => onPrefsChange({ minimized: false })}
                    className={cn(
                        "absolute z-20 flex items-center gap-2 rounded-full bg-zinc-900/90 border border-zinc-700 px-3 py-2 text-xs text-white shadow-xl hover:bg-zinc-800",
                        CORNER_CLASSES[prefs.corner]
                    )}
                >
                    <Video className="size-4" />
                    {t("selfView.show")}
                </button>
            )}
        </>
    );
}
