import { Check, Columns2, LayoutGrid } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { SIZE_PRESETS, type SelfViewPrefs, type SizePreset } from "../lib/self-view-position";

const SIZE_LABEL_KEYS = {
    small: "selfView.small",
    medium: "selfView.medium",
    large: "selfView.large",
} as const satisfies Record<SizePreset, string>;

interface LayoutMenuProps {
    prefs: SelfViewPrefs;
    onPrefsChange: (patch: Partial<SelfViewPrefs>) => void;
}

export function LayoutMenu({ prefs, onPrefsChange }: LayoutMenuProps) {
    const { t } = useTranslation("consulta");
    const sideBySide = prefs.layout === "side-by-side";

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button
                    variant="secondary"
                    size="lg"
                    aria-label={t("room.layout")}
                    title={t("room.layout")}
                    className={cn("rounded-full px-4", "bg-zinc-800 hover:bg-zinc-700 text-white")}
                >
                    <LayoutGrid className="size-5" />
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent side="top" className="bg-zinc-900 border-zinc-700 text-white min-w-52">
                <DropdownMenuLabel className="text-zinc-400">{t("room.layout")}</DropdownMenuLabel>
                <DropdownMenuSeparator className="bg-zinc-700" />
                <DropdownMenuItem
                    onClick={() => onPrefsChange({ layout: "spotlight" })}
                    className="hover:bg-zinc-800 cursor-pointer gap-2"
                >
                    <Check className={cn("size-3.5", sideBySide ? "opacity-0" : "opacity-100")} />
                    {t("room.spotlight")}
                </DropdownMenuItem>
                <DropdownMenuItem
                    onClick={() => onPrefsChange({ layout: "side-by-side" })}
                    className="hover:bg-zinc-800 cursor-pointer gap-2"
                >
                    <Check className={cn("size-3.5", sideBySide ? "opacity-100" : "opacity-0")} />
                    <Columns2 className="size-3.5" />
                    {t("room.sideBySide")}
                </DropdownMenuItem>
                <DropdownMenuSeparator className="bg-zinc-700" />
                <DropdownMenuLabel className="text-zinc-400">{t("selfView.title")}</DropdownMenuLabel>
                {(Object.keys(SIZE_PRESETS) as SizePreset[]).map((preset) => (
                    <DropdownMenuItem
                        key={preset}
                        disabled={sideBySide}
                        onClick={() =>
                            onPrefsChange({ width: SIZE_PRESETS[preset], minimized: false })
                        }
                        className="hover:bg-zinc-800 cursor-pointer gap-2"
                    >
                        <Check
                            className={cn(
                                "size-3.5",
                                prefs.width === SIZE_PRESETS[preset] ? "opacity-100" : "opacity-0"
                            )}
                        />
                        {t(SIZE_LABEL_KEYS[preset])}
                    </DropdownMenuItem>
                ))}
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
