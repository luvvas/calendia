/// <reference types="bun" />

import { describe, expect, it } from "bun:test";
import { contrastHex, contrastRatio } from "../src/lib/theme";
import { findPreset, THEME_PRESETS, withPreset } from "../src/lib/theme-presets";

describe("temas prontos", () => {
    it("têm texto legível em todas as cores", () => {
        for (const { name, colors } of THEME_PRESETS) {
            for (const [key, hex] of Object.entries(colors)) {
                expect(contrastRatio(hex, contrastHex(hex)), `${name} ${key}`).toBeGreaterThanOrEqual(4.5);
            }
        }
    });

    it("têm botão que se destaca do fundo linho pelo menos tanto quanto o terracota padrão", () => {
        const minimum = contrastRatio(THEME_PRESETS[0].preview.button, "#f8f2eb");
        for (const { name, preview } of THEME_PRESETS) {
            expect(contrastRatio(preview.button, "#f8f2eb"), name).toBeGreaterThanOrEqual(minimum);
        }
    });

    it("são reconhecidos pelas cores, sem diferenciar maiúsculas", () => {
        for (const preset of THEME_PRESETS) expect(findPreset(preset.colors)?.id).toBe(preset.id);
        expect(findPreset({})?.id).toBe("calendia");
        expect(findPreset({ primary: "", sidebar: "" })?.id).toBe("calendia");
        const salvia = THEME_PRESETS[1].colors;
        expect(findPreset({ ...salvia, button: salvia.button?.toUpperCase() })?.id).toBe("salvia");
    });

    it("mudar uma cor vira personalizado", () => {
        expect(findPreset({ ...THEME_PRESETS[1].colors, button: "#123456" })).toBeNull();
        expect(findPreset({ button: "#123456" })).toBeNull();
    });

    it("trocar de tema substitui as cores e preserva a escolha das ilustrações", () => {
        expect(withPreset({ button: "#123456", illustrations: false }, THEME_PRESETS[0])).toEqual({ illustrations: false });
    });
});

describe("contrastHex", () => {
    it("usa tinta quente em fundo claro, claro em fundo escuro e preto no meio-termo", () => {
        expect(contrastHex("#f8f2eb")).toBe("#2a211c");
        expect(contrastHex("#46707f")).toBe("#fafafa");
        expect(contrastHex("#808080")).toBe("#0a0a0a");
    });
});
