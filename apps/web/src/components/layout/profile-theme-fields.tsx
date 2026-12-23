import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import type { ThemeColors, ThemeConfig } from "@/lib/theme";
import { findPreset, THEME_PRESETS, withPreset, type ThemePreset } from "@/lib/theme-presets";
import { cn } from "@/lib/utils";
import { Check, ChevronDown, X } from "lucide-react";

export const HEX_RE = /^#[0-9a-fA-F]{6}$/;

function ColorPickerField({
    label,
    description,
    value,
    onChange,
}: {
    label: string;
    description: string;
    value: string;
    onChange: (hex: string) => void;
}) {
    const valid = HEX_RE.test(value);

    return (
        <div className="space-y-1.5">
            <Label className="text-sm font-medium">{label}</Label>
            <p className="text-xs text-muted-foreground">{description}</p>
            <div className="flex items-center gap-2">
                <label
                    className="relative size-9 shrink-0 rounded-md border-2 cursor-pointer overflow-hidden transition-shadow hover:shadow-md focus-within:ring-2 focus-within:ring-ring"
                    style={{
                        borderColor: valid ? value : "var(--border)",
                        backgroundColor: valid ? value : "var(--muted)",
                    }}
                >
                    <input
                        type="color"
                        aria-label={label}
                        className="absolute inset-0 opacity-0 w-full h-full cursor-pointer"
                        value={valid ? value : "#000000"}
                        onChange={(e) => onChange(e.target.value)}
                    />
                </label>

                <Input
                    value={value}
                    onChange={(e) => {
                        const v = e.target.value;
                        onChange(v.startsWith("#") ? v : `#${v}`);
                    }}
                    placeholder="#rrggbb"
                    className="font-mono text-sm flex-1"
                    maxLength={7}
                />

                {value && (
                    <button
                        type="button"
                        onClick={() => onChange("")}
                        className="text-muted-foreground hover:text-foreground transition-colors"
                        title="Remover cor"
                        aria-label="Remover cor"
                    >
                        <X className="size-4" />
                    </button>
                )}
            </div>
        </div>
    );
}

const FIELDS: { key: keyof ThemeColors; label: string; description: string }[] = [
    { key: "primary", label: "Cor do Cabeçalho", description: "Fundo do cabeçalho das páginas" },
    { key: "sidebar", label: "Cor da Barra Lateral", description: "Fundo da barra de navegação" },
    { key: "tableHeader", label: "Cor do Cabeçalho das Tabelas", description: "Fundo do cabeçalho das tabelas de dados" },
    { key: "button", label: "Cor dos Botões", description: "Botões de ação e itens ativos na navegação" },
];

function PresetPreview({ preview }: { preview: ThemePreset["preview"] }) {
    return (
        <span aria-hidden="true" className="flex h-14 w-full overflow-hidden rounded-md border">
            <span className="w-1/4 shrink-0" style={{ backgroundColor: preview.sidebar }} />
            <span className="flex flex-1 flex-col bg-background">
                <span className="h-3 border-b" style={{ backgroundColor: preview.header }} />
                <span className="flex flex-1 items-center justify-between gap-2 px-2">
                    <span className="h-1.5 w-1/2 rounded-full bg-muted-foreground/25" />
                    <span className="h-3.5 w-6 rounded" style={{ backgroundColor: preview.button }} />
                </span>
            </span>
        </span>
    );
}

export function ProfileThemeFields({
    value,
    onChange,
}: {
    value: ThemeConfig;
    onChange: (next: ThemeConfig) => void;
}) {
    const selected = findPreset(value);

    return (
        <div className="flex flex-col gap-6">
            <fieldset className="space-y-3">
                <legend className="text-sm font-medium">Tema</legend>
                <p className="text-xs text-muted-foreground">
                    {selected
                        ? "Escolha uma combinação pronta. O resultado aparece na hora e só vale depois que você salvar."
                        : "Você está usando cores personalizadas. Escolher um tema substitui essas cores."}
                </p>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {THEME_PRESETS.map((preset) => {
                        const isSelected = preset.id === selected?.id;
                        return (
                            <label
                                key={preset.id}
                                className={cn(
                                    "relative cursor-pointer space-y-2 rounded-lg border bg-card p-2 transition-colors has-focus-visible:ring-3 has-focus-visible:ring-ring/50",
                                    isSelected ? "border-primary ring-1 ring-primary" : "hover:border-primary/50"
                                )}
                            >
                                <input
                                    type="radio"
                                    name="theme-preset"
                                    className="sr-only"
                                    checked={isSelected}
                                    onChange={() => onChange(withPreset(value, preset))}
                                />
                                <PresetPreview preview={preset.preview} />
                                <span className="flex items-start justify-between gap-1 px-0.5">
                                    <span className="min-w-0">
                                        <span className="block text-sm font-medium">{preset.name}</span>
                                        <span className="block text-xs text-muted-foreground">{preset.description}</span>
                                    </span>
                                    {isSelected && <Check className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />}
                                </span>
                            </label>
                        );
                    })}
                </div>
            </fieldset>

            <div className="flex items-center justify-between gap-3 rounded-lg border p-3">
                <div className="space-y-0.5">
                    <Label htmlFor="illustrations" className="text-sm font-medium">
                        Mostrar ilustrações
                    </Label>
                    <p className="text-xs text-muted-foreground">
                        Plantas, poltrona e outros objetos na tela Início, na barra lateral e em listas vazias
                    </p>
                </div>
                <Switch
                    id="illustrations"
                    checked={value.illustrations !== false}
                    onCheckedChange={(checked) => onChange({ ...value, illustrations: checked ? undefined : false })}
                />
            </div>

            <details className="group rounded-lg border" open={selected === null}>
                <summary className="flex cursor-pointer list-none items-center justify-between gap-2 rounded-lg p-3 text-sm font-medium focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none [&::-webkit-details-marker]:hidden">
                    Personalizar cores
                    <ChevronDown className="size-4 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden="true" />
                </summary>
                <div className="flex flex-col gap-4 border-t p-3">
                    {FIELDS.map((field) => (
                        <ColorPickerField
                            key={field.key}
                            label={field.label}
                            description={field.description}
                            value={value[field.key] ?? ""}
                            onChange={(hex) => onChange({ ...value, [field.key]: hex })}
                        />
                    ))}
                </div>
            </details>
        </div>
    );
}
