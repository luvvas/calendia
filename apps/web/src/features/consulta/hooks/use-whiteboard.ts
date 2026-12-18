import { useCallback, useEffect, useRef, useState } from "react";
import {
    chunkPoints,
    makeMessageId,
    roundPoint,
    type BoardColor,
    type BoardPoint,
    type BoardTool,
    type ChannelMessage,
} from "../lib/call-protocol";
import type { CallChannel } from "./use-webrtc-call";

export interface BoardStroke {
    tool: BoardTool;
    color: BoardColor;
    points: BoardPoint[];
}

const MAX_BOARD_POINTS = 100_000;

interface ActiveStroke {
    id: string;
    tool: BoardTool;
    color: BoardColor;
    pending: BoardPoint[];
}

export function useWhiteboard({ open: channelOpen, send, subscribe }: CallChannel, canDraw: boolean, active: boolean) {
    const [open, setOpenState] = useState(false);
    const [revision, setRevision] = useState(0);
    const strokesRef = useRef(new Map<string, BoardStroke>());
    const activeStrokeRef = useRef<ActiveStroke | null>(null);
    const flushFrameRef = useRef<number | null>(null);
    const openRef = useRef(false);
    const pointCountRef = useRef(0);

    const bump = useCallback(() => setRevision((n) => n + 1), []);

    const appendPoints = useCallback((id: string, tool: BoardTool, color: BoardColor, points: BoardPoint[]) => {
        if (pointCountRef.current + points.length > MAX_BOARD_POINTS) return false;
        pointCountRef.current += points.length;
        const stroke = strokesRef.current.get(id);
        if (stroke) stroke.points.push(...points);
        else strokesRef.current.set(id, { tool, color, points: [...points] });
        return true;
    }, []);

    const resetBoard = useCallback(() => {
        strokesRef.current.clear();
        pointCountRef.current = 0;
        activeStrokeRef.current = null;
        if (flushFrameRef.current !== null) cancelAnimationFrame(flushFrameRef.current);
        flushFrameRef.current = null;
    }, []);

    const [prevActive, setPrevActive] = useState(active);
    if (prevActive !== active) {
        setPrevActive(active);
        if (!active) setOpenState(false);
    }

    useEffect(() => {
        if (active) return;
        resetBoard();
        openRef.current = false;
    }, [active, resetBoard]);

    useEffect(() => {
        if (canDraw) return;
        return subscribe((message: ChannelMessage) => {
            if (message.t === "board") {
                openRef.current = message.open;
                setOpenState(message.open);
            } else if (message.t === "clear") {
                resetBoard();
                bump();
            } else if (message.t === "stroke" && appendPoints(message.id, message.tool, message.color, message.points)) {
                bump();
            }
        });
    }, [canDraw, subscribe, appendPoints, resetBoard, bump]);

    useEffect(() => {
        if (!canDraw || !channelOpen) return;
        send({ t: "board", open: openRef.current });
        for (const [id, stroke] of strokesRef.current) {
            for (const points of chunkPoints(stroke.points)) {
                send({ t: "stroke", id, tool: stroke.tool, color: stroke.color, points });
            }
        }
    }, [canDraw, channelOpen, send]);

    const setOpen = useCallback(
        (value: boolean) => {
            if (!canDraw) return;
            openRef.current = value;
            setOpenState(value);
            send({ t: "board", open: value });
        },
        [canDraw, send]
    );

    const flush = useCallback(() => {
        flushFrameRef.current = null;
        const stroke = activeStrokeRef.current;
        if (!stroke || stroke.pending.length === 0) return;
        const pending = stroke.pending;
        stroke.pending = [];
        for (const points of chunkPoints(pending)) {
            send({ t: "stroke", id: stroke.id, tool: stroke.tool, color: stroke.color, points });
        }
    }, [send]);

    const scheduleFlush = useCallback(() => {
        if (flushFrameRef.current === null) flushFrameRef.current = requestAnimationFrame(flush);
    }, [flush]);

    const beginStroke = useCallback(
        (tool: BoardTool, color: BoardColor, x: number, y: number) => {
            if (!canDraw) return;
            const point = roundPoint(x, y);
            const stroke: ActiveStroke = { id: makeMessageId(), tool, color, pending: [point] };
            if (!appendPoints(stroke.id, tool, color, [point])) return;
            activeStrokeRef.current = stroke;
            bump();
            scheduleFlush();
        },
        [canDraw, appendPoints, bump, scheduleFlush]
    );

    const extendStroke = useCallback(
        (x: number, y: number) => {
            const stroke = activeStrokeRef.current;
            if (!stroke) return;
            const point = roundPoint(x, y);
            if (!appendPoints(stroke.id, stroke.tool, stroke.color, [point])) return;
            stroke.pending.push(point);
            bump();
            scheduleFlush();
        },
        [appendPoints, bump, scheduleFlush]
    );

    const endStroke = useCallback(() => {
        if (flushFrameRef.current !== null) cancelAnimationFrame(flushFrameRef.current);
        flush();
        activeStrokeRef.current = null;
    }, [flush]);

    const clear = useCallback(() => {
        if (!canDraw) return;
        resetBoard();
        send({ t: "clear" });
        bump();
    }, [canDraw, resetBoard, send, bump]);

    useEffect(
        () => () => {
            if (flushFrameRef.current !== null) cancelAnimationFrame(flushFrameRef.current);
        },
        []
    );

    return {
        open,
        setOpen,
        revision,
        strokesRef,
        beginStroke,
        extendStroke,
        endStroke,
        clear,
    };
}
