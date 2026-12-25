/// <reference types="bun" />

import { describe, expect, test } from "bun:test";
import { fitScreenshot, MAX_SCREENSHOT_CHARS } from "../src/components/layout/feedback-image";

describe("fitScreenshot", () => {
    test("usa a melhor qualidade quando ela cabe", () => {
        const sides: number[] = [];
        fitScreenshot((side) => {
            sides.push(side);
            return "ok";
        });
        expect(sides).toEqual([1600]);
    });

    test("reduz até caber no limite", () => {
        const result = fitScreenshot((side) => "x".repeat(side > 1200 ? MAX_SCREENSHOT_CHARS + 1 : 10));
        expect(result).toHaveLength(10);
    });

    test("falha quando nada cabe", () => {
        expect(() => fitScreenshot(() => "x".repeat(MAX_SCREENSHOT_CHARS + 1))).toThrow();
    });
});
