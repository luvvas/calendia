import type { BoardColor, BoardPoint, BoardTool } from "./call-protocol";

export const BOARD_ASPECT = 16 / 9;
export const BOARD_BACKGROUND = "#ffffff";
const PEN_WIDTH = 0.004;
const ERASER_WIDTH = 0.03;

interface DrawableStroke {
    tool: BoardTool;
    color: BoardColor;
    points: BoardPoint[];
}

export function fitBoard(width: number, height: number) {
    if (width <= 0 || height <= 0) return { width: 0, height: 0 };
    const fittedWidth = Math.min(width, height * BOARD_ASPECT);
    return { width: Math.floor(fittedWidth), height: Math.floor(fittedWidth / BOARD_ASPECT) };
}

export function strokeWidth(tool: BoardTool, boardWidth: number) {
    return Math.max(1, (tool === "eraser" ? ERASER_WIDTH : PEN_WIDTH) * boardWidth);
}

export function drawBoard(
    ctx: CanvasRenderingContext2D,
    strokes: Iterable<DrawableStroke>,
    width: number,
    height: number
) {
    ctx.fillStyle = BOARD_BACKGROUND;
    ctx.fillRect(0, 0, width, height);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    for (const stroke of strokes) {
        const [first, ...rest] = stroke.points;
        if (!first) continue;
        ctx.strokeStyle = stroke.tool === "eraser" ? BOARD_BACKGROUND : stroke.color;
        ctx.lineWidth = strokeWidth(stroke.tool, width);
        ctx.beginPath();
        ctx.moveTo(first[0] * width, first[1] * height);
        if (rest.length === 0) ctx.lineTo(first[0] * width, first[1] * height);
        for (const [x, y] of rest) ctx.lineTo(x * width, y * height);
        ctx.stroke();
    }
}
