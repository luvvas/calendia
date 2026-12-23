import type { ThemeColors, ThemeConfig } from "./theme";

export interface ThemePreset {
    id: "calendia" | "salvia" | "lavanda" | "mar" | "rose" | "grafite";
    colors: ThemeColors;
    preview: { header: string; sidebar: string; button: string };
}

function preset(id: ThemePreset["id"], colors: Required<ThemeColors>): ThemePreset {
    return { id, colors, preview: { header: colors.primary, sidebar: colors.sidebar, button: colors.button } };
}

export const THEME_PRESETS: ThemePreset[] = [
    {
        id: "calendia",
        colors: {},
        preview: { header: "#f8f2eb", sidebar: "#efe6dc", button: "#a95a45" },
    },
    preset("salvia", { primary: "#f1f1e6", sidebar: "#e3e6d6", button: "#5f7350", tableHeader: "#f1f3e8" }),
    preset("lavanda", { primary: "#f3eef2", sidebar: "#e6dde6", button: "#7a6188", tableHeader: "#f5f0f5" }),
    preset("mar", { primary: "#edf1f1", sidebar: "#dae3e5", button: "#46707f", tableHeader: "#eff4f4" }),
    preset("rose", { primary: "#f8ece8", sidebar: "#f0dcd6", button: "#a8566a", tableHeader: "#faf0ed" }),
    preset("grafite", { primary: "#f1efec", sidebar: "#e2dfdb", button: "#4f4a46", tableHeader: "#f3f1ee" }),
];

const COLOR_KEYS = ["primary", "sidebar", "button", "tableHeader"] as const;

export function findPreset(config: ThemeConfig): ThemePreset | null {
    return (
        THEME_PRESETS.find(({ colors }) =>
            COLOR_KEYS.every((key) => (config[key] ?? "").toLowerCase() === (colors[key] ?? ""))
        ) ?? null
    );
}

export function withPreset(config: ThemeConfig, { colors }: ThemePreset): ThemeConfig {
    return { ...colors, illustrations: config.illustrations };
}
