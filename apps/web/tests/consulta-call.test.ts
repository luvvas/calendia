/// <reference types="bun" />

import { describe, expect, test } from "bun:test";
import {
    CHAT_MAX_LENGTH,
    STROKE_MAX_POINTS,
    chunkPoints,
    parseChannelMessage,
    roundPoint,
    type BoardPoint,
} from "../src/features/consulta/lib/call-protocol";
import { splitChatLinks } from "../src/features/consulta/lib/chat-links";
import { fitBoard } from "../src/features/consulta/lib/draw-board";
import { sameView, visibleFrame } from "../src/features/consulta/lib/framing";
import {
    DEFAULT_SELF_VIEW,
    SELF_VIEW_MAX_WIDTH,
    SELF_VIEW_MIN_WIDTH,
    clampWidth,
    fitWidthToStage,
    isDrag,
    nearestCorner,
    parseSelfViewPrefs,
    resizedWidth,
} from "../src/features/consulta/lib/self-view-position";

describe("parseChannelMessage", () => {
    test("aceita mensagem de chat, corta o texto no limite e ignora horário vindo do outro lado", () => {
        const long = "a".repeat(CHAT_MAX_LENGTH + 50);
        const parsed = parseChannelMessage(JSON.stringify({ t: "chat", id: "abc-1", text: `  ${long}  `, at: 1e20 }));
        expect(parsed).toEqual({ t: "chat", id: "abc-1", text: "a".repeat(CHAT_MAX_LENGTH) });
    });

    test("recusa chat vazio, id estranho, JSON inválido e tipo desconhecido", () => {
        expect(parseChannelMessage(JSON.stringify({ t: "chat", id: "x", text: "   " }))).toBeNull();
        expect(parseChannelMessage(JSON.stringify({ t: "chat", id: "<img>", text: "oi" }))).toBeNull();
        expect(parseChannelMessage("{nope")).toBeNull();
        expect(parseChannelMessage(JSON.stringify({ t: "file", name: "x.pdf" }))).toBeNull();
        expect(parseChannelMessage(new ArrayBuffer(4))).toBeNull();
    });

    test("traços: só cores da paleta, pontos presos entre 0 e 1 e no máximo um lote", () => {
        expect(
            parseChannelMessage(
                JSON.stringify({ t: "stroke", id: "s1", tool: "pen", color: "#dc2626", points: [[1.5, -0.2], [0.123456, 0.5]] })
            )
        ).toEqual({ t: "stroke", id: "s1", tool: "pen", color: "#dc2626", points: [[1, 0], [0.1235, 0.5]] });

        expect(
            parseChannelMessage(JSON.stringify({ t: "stroke", id: "s1", tool: "pen", color: "url(x)", points: [[0, 0]] }))
        ).toBeNull();
        expect(
            parseChannelMessage(JSON.stringify({ t: "stroke", id: "s1", tool: "pen", color: "#dc2626", points: [[0, "1"]] }))
        ).toBeNull();
        const tooMany = Array.from({ length: STROKE_MAX_POINTS + 1 }, () => [0, 0]);
        expect(
            parseChannelMessage(JSON.stringify({ t: "stroke", id: "s1", tool: "pen", color: "#dc2626", points: tooMany }))
        ).toBeNull();
    });

    test("estado do quadro, limpar, compartilhamento de tela e despedida", () => {
        expect(parseChannelMessage(JSON.stringify({ t: "board", open: true }))).toEqual({ t: "board", open: true });
        expect(parseChannelMessage(JSON.stringify({ t: "board", open: "sim" }))).toBeNull();
        expect(parseChannelMessage(JSON.stringify({ t: "clear" }))).toEqual({ t: "clear" });
        expect(parseChannelMessage(JSON.stringify({ t: "screen", active: false }))).toEqual({ t: "screen", active: false });
        expect(parseChannelMessage(JSON.stringify({ t: "bye" }))).toEqual({ t: "bye" });
        expect(parseChannelMessage(JSON.stringify({ t: "view", aspect: 0.46213, fit: "cover" }))).toEqual({
            t: "view",
            aspect: 0.462,
            fit: "cover",
        });
        expect(parseChannelMessage(JSON.stringify({ t: "view", aspect: 40, fit: "cover" }))).toBeNull();
        expect(parseChannelMessage(JSON.stringify({ t: "view", aspect: 1, fit: "stretch" }))).toBeNull();
    });
});

describe("pontos do quadro", () => {
    test("roundPoint normaliza e arredonda", () => {
        expect(roundPoint(0.333333, 2)).toEqual([0.3333, 1]);
    });

    test("chunkPoints divide traços longos em lotes que o parser aceita", () => {
        const points: BoardPoint[] = Array.from({ length: 450 }, (_, i) => [i / 450, 0]);
        const chunks = chunkPoints(points);
        expect(chunks.map((c) => c.length)).toEqual([200, 200, 50]);
        expect(chunks.flat()).toEqual(points);
    });

    test("fitBoard mantém 16:9 dentro da área", () => {
        expect(fitBoard(1600, 2000)).toEqual({ width: 1600, height: 900 });
        expect(fitBoard(2000, 900)).toEqual({ width: 1600, height: 900 });
        expect(fitBoard(0, 500)).toEqual({ width: 0, height: 0 });
    });
});

describe("splitChatLinks", () => {
    test("separa links http(s) e www do texto, sem a pontuação final", () => {
        expect(splitChatLinks("Veja https://exemplo.com/a?b=1, e www.cvv.org.br.")).toEqual([
            { kind: "text", value: "Veja " },
            { kind: "link", value: "https://exemplo.com/a?b=1", href: "https://exemplo.com/a?b=1" },
            { kind: "text", value: ", e " },
            { kind: "link", value: "www.cvv.org.br", href: "https://www.cvv.org.br" },
            { kind: "text", value: "." },
        ]);
    });

    test("não transforma javascript: nem HTML em link", () => {
        expect(splitChatLinks("javascript:alert(1) <b>oi</b>")).toEqual([
            { kind: "text", value: "javascript:alert(1) <b>oi</b>" },
        ]);
    });
});

describe("posição da própria câmera", () => {
    test("nearestCorner escolhe o canto pelo centro da miniatura", () => {
        expect(nearestCorner(100, 100, 1000, 800)).toBe("top-left");
        expect(nearestCorner(900, 100, 1000, 800)).toBe("top-right");
        expect(nearestCorner(100, 700, 1000, 800)).toBe("bottom-left");
        expect(nearestCorner(900, 700, 1000, 800)).toBe("bottom-right");
    });

    test("isDrag separa toque de arrasto", () => {
        expect(isDrag(2, 3)).toBe(false);
        expect(isDrag(6, 0)).toBe(true);
    });

    test("parseSelfViewPrefs volta ao padrão com dado salvo inválido", () => {
        expect(parseSelfViewPrefs(null)).toEqual(DEFAULT_SELF_VIEW);
        expect(parseSelfViewPrefs("{")).toEqual(DEFAULT_SELF_VIEW);
        expect(
            parseSelfViewPrefs(JSON.stringify({ corner: "meio", minimized: "x", width: "g", layout: "grade" }))
        ).toEqual(DEFAULT_SELF_VIEW);
        expect(
            parseSelfViewPrefs(JSON.stringify({ corner: "top-left", minimized: true, width: 9000, layout: "side-by-side" }))
        ).toEqual({ corner: "top-left", minimized: true, width: SELF_VIEW_MAX_WIDTH, layout: "side-by-side" });
    });

    test("redimensionar cresce para longe do canto ancorado, mantendo os limites", () => {
        expect(resizedWidth(200, "bottom-right", -50, 0)).toBe(250);
        expect(resizedWidth(200, "bottom-left", 50, 0)).toBe(250);
        expect(resizedWidth(200, "top-left", 0, 18)).toBe(232);
        expect(resizedWidth(200, "bottom-right", 0, -18)).toBe(232);
        expect(resizedWidth(200, "bottom-right", 500, 0)).toBe(SELF_VIEW_MIN_WIDTH);
        expect(resizedWidth(200, "bottom-right", -900, 0)).toBe(SELF_VIEW_MAX_WIDTH);
    });

    test("a miniatura nunca passa de 45% da largura do palco", () => {
        expect(fitWidthToStage(400, 390)).toBe(175);
        expect(fitWidthToStage(200, 1280)).toBe(200);
        expect(fitWidthToStage(200, 0)).toBe(200);
        expect(clampWidth(Number.NaN)).toBe(DEFAULT_SELF_VIEW.width);
    });
});

describe("moldura do enquadramento", () => {
    test("celular em pé vendo câmera 16:9 cortada: faixa central na miniatura 16:9", () => {
        const frame = visibleFrame(16 / 9, 16 / 9, 9 / 16, "cover");
        expect(frame?.width).toBeCloseTo(0.3164, 3);
        expect(frame?.height).toBe(1);
        expect(frame?.left).toBeCloseTo((1 - 0.3164) / 2, 3);
        expect(frame?.top).toBe(0);
    });

    test("câmera 4:3 numa miniatura 16:9 desconta o que a própria miniatura já corta", () => {
        const frame = visibleFrame(4 / 3, 16 / 9, 390 / 844, "cover");
        expect(frame?.width).toBeCloseTo(0.3466, 3);
        expect(frame?.height).toBe(1);
    });

    test("sem moldura quando o outro lado vê a imagem inteira ou quase inteira", () => {
        expect(visibleFrame(16 / 9, 16 / 9, 9 / 16, "contain")).toBeNull();
        expect(visibleFrame(16 / 9, 16 / 9, 1.6, "cover")).toBeNull();
        expect(visibleFrame(16 / 9, 16 / 9, Number.NaN, "cover")).toBeNull();
    });

    test("sameView ignora variações pequenas de tamanho", () => {
        expect(sameView(null, { aspect: 1, fit: "cover" })).toBe(false);
        expect(sameView({ aspect: 1, fit: "cover" }, { aspect: 1.01, fit: "cover" })).toBe(true);
        expect(sameView({ aspect: 1, fit: "cover" }, { aspect: 1, fit: "contain" })).toBe(false);
    });
});
