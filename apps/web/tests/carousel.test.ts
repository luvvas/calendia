/// <reference types="bun" />

import { describe, expect, it } from "bun:test";
import { stepSlide } from "../src/pages/landing/carousel";

describe("stepSlide", () => {
    it("avança e volta ao primeiro depois do último", () => {
        expect(stepSlide(0, 4, 1)).toBe(1);
        expect(stepSlide(3, 4, 1)).toBe(0);
    });

    it("recua do primeiro para o último", () => {
        expect(stepSlide(0, 4, -1)).toBe(3);
    });

    it("devolve 0 sem slides", () => {
        expect(stepSlide(2, 0, 1)).toBe(0);
    });
});
