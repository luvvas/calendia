import { Download, Eraser, Pencil, Trash2, X } from "lucide-react";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { BOARD_COLORS, type BoardColor, type BoardTool } from "../lib/call-protocol";
import { drawBoard, fitBoard } from "../lib/draw-board";
import type { useWhiteboard } from "../hooks/use-whiteboard";

interface WhiteboardProps {
    board: ReturnType<typeof useWhiteboard>;
    canDraw: boolean;
}

const PEN_LABEL_KEYS = {
    "#18181b": "board.penBlack",
    "#dc2626": "board.penRed",
    "#2563eb": "board.penBlue",
    "#16a34a": "board.penGreen",
} as const satisfies Record<BoardColor, string>;

function fileName() {
    const now = new Date();
    const pad = (n: number) => String(n).padStart(2, "0");
    return `quadro-${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}.png`;
}

export function Whiteboard({ board, canDraw }: WhiteboardProps) {
    const { t } = useTranslation("consulta");
    const areaRef = useRef<HTMLDivElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const drawingPointerRef = useRef<number | null>(null);
    const [size, setSize] = useState({ width: 0, height: 0 });
    const [tool, setTool] = useState<BoardTool>("pen");
    const [color, setColor] = useState<BoardColor>(BOARD_COLORS[0]);
    const { revision, strokesRef, beginStroke, extendStroke, endStroke, clear, setOpen } = board;

    useEffect(() => {
        const area = areaRef.current;
        if (!area) return;
        const observer = new ResizeObserver(([entry]) => {
            if (!entry) return;
            const next = fitBoard(entry.contentRect.width, entry.contentRect.height);
            setSize((current) =>
                current.width === next.width && current.height === next.height ? current : next
            );
        });
        observer.observe(area);
        return () => observer.disconnect();
    }, []);

    useEffect(() => {
        const canvas = canvasRef.current;
        const ctx = canvas?.getContext("2d");
        if (!canvas || !ctx || size.width === 0) return;
        const dpr = window.devicePixelRatio || 1;
        const pixelWidth = Math.round(size.width * dpr);
        const pixelHeight = Math.round(size.height * dpr);
        if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
            canvas.width = pixelWidth;
            canvas.height = pixelHeight;
        }
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        drawBoard(ctx, strokesRef.current.values(), size.width, size.height);
    }, [revision, size, strokesRef]);

    const toUnit = (e: PointerEvent<HTMLCanvasElement>) => {
        const rect = e.currentTarget.getBoundingClientRect();
        return [(e.clientX - rect.left) / rect.width, (e.clientY - rect.top) / rect.height] as const;
    };

    const handlePointerDown = (e: PointerEvent<HTMLCanvasElement>) => {
        if (!canDraw || drawingPointerRef.current !== null) return;
        if (e.pointerType === "mouse" && e.button !== 0) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        drawingPointerRef.current = e.pointerId;
        const [x, y] = toUnit(e);
        beginStroke(tool, color, x, y);
    };

    const handlePointerMove = (e: PointerEvent<HTMLCanvasElement>) => {
        if (drawingPointerRef.current !== e.pointerId) return;
        const rect = e.currentTarget.getBoundingClientRect();
        const coalesced = e.nativeEvent.getCoalescedEvents?.() ?? [];
        for (const event of coalesced.length > 0 ? coalesced : [e.nativeEvent]) {
            extendStroke((event.clientX - rect.left) / rect.width, (event.clientY - rect.top) / rect.height);
        }
    };

    const handlePointerEnd = (e: PointerEvent<HTMLCanvasElement>) => {
        if (drawingPointerRef.current !== e.pointerId) return;
        drawingPointerRef.current = null;
        endStroke();
    };

    const saveImage = () => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        canvas.toBlob((blob) => {
            if (!blob) {
                toast.error(t("errors.saveImage"));
                return;
            }
            const url = URL.createObjectURL(blob);
            const link = document.createElement("a");
            link.href = url;
            link.download = fileName();
            link.click();
            setTimeout(() => URL.revokeObjectURL(url), 1000);
        }, "image/png");
    };

    return (
        <div className="absolute inset-0 z-[15] flex flex-col items-center gap-3 bg-zinc-950/85 px-4 pt-14 pb-24">
            <div
                role="toolbar"
                aria-label={t("board.tools")}
                className="flex flex-wrap items-center justify-center gap-1 rounded-full bg-zinc-900 border border-zinc-700 px-2 py-1 text-white"
            >
                {canDraw ? (
                    <>
                        {BOARD_COLORS.map((value) => (
                            <button
                                key={value}
                                type="button"
                                aria-label={t(PEN_LABEL_KEYS[value])}
                                aria-pressed={tool === "pen" && color === value}
                                onClick={() => {
                                    setTool("pen");
                                    setColor(value);
                                }}
                                className={cn(
                                    "flex size-8 items-center justify-center rounded-full",
                                    tool === "pen" && color === value ? "bg-zinc-700" : "hover:bg-zinc-800"
                                )}
                            >
                                <span className="size-4 rounded-full border border-white/40" style={{ backgroundColor: value }} />
                            </button>
                        ))}
                        <button
                            type="button"
                            aria-label={t("board.eraser")}
                            aria-pressed={tool === "eraser"}
                            onClick={() => setTool("eraser")}
                            className={cn(
                                "flex size-8 items-center justify-center rounded-full",
                                tool === "eraser" ? "bg-zinc-700" : "hover:bg-zinc-800"
                            )}
                        >
                            <Eraser className="size-4" />
                        </button>
                        <span className="mx-1 h-5 w-px bg-zinc-700" />
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={clear}
                            className="gap-1.5 rounded-full text-white hover:bg-zinc-800 hover:text-white"
                        >
                            <Trash2 className="size-4" />
                            {t("board.clear")}
                        </Button>
                    </>
                ) : (
                    <span className="flex items-center gap-1.5 px-2 text-xs text-zinc-300">
                        <Pencil className="size-3.5" />
                        {t("board.patientTitle")}
                    </span>
                )}
                <Button
                    variant="ghost"
                    size="sm"
                    onClick={saveImage}
                    className="gap-1.5 rounded-full text-white hover:bg-zinc-800 hover:text-white"
                >
                    <Download className="size-4" />
                    {t("board.saveImage")}
                </Button>
                {canDraw && (
                    <Button
                        variant="ghost"
                        size="icon"
                        aria-label={t("room.closeBoard")}
                        onClick={() => setOpen(false)}
                        className="size-8 rounded-full text-white hover:bg-zinc-800 hover:text-white"
                    >
                        <X className="size-4" />
                    </Button>
                )}
            </div>

            <div ref={areaRef} className="flex min-h-0 w-full flex-1 items-center justify-center">
                <canvas
                    ref={canvasRef}
                    role="img"
                    aria-label={t("board.label")}
                    onPointerDown={handlePointerDown}
                    onPointerMove={handlePointerMove}
                    onPointerUp={handlePointerEnd}
                    onPointerCancel={handlePointerEnd}
                    style={{ width: size.width, height: size.height }}
                    className={cn("rounded-lg shadow-2xl touch-none", canDraw ? "cursor-crosshair" : "cursor-default")}
                />
            </div>
        </div>
    );
}
