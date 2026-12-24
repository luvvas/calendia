import { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { Check, ChevronDown, Search } from "lucide-react";
import { useMarkSheetChanged } from "@/components/layout/app-sheet-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { matchesSearch } from "@/utils/search";
import type { SelectOption } from "../appointment-schema";

interface PatientPickerProps {
    id: string;
    value: string;
    options: readonly SelectOption[];
    disabled: boolean;
    onChange: (value: string) => void;
}

export function PatientPicker({ id, value, options, disabled, onChange }: PatientPickerProps) {
    const { t } = useTranslation("agendamento");
    const markSheetChanged = useMarkSheetChanged();
    const listId = useId();
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState("");
    const [activeIndex, setActiveIndex] = useState(0);

    const selected = options.find((option) => option.value === value);
    const visible = options.filter((option) => matchesSearch(option.label, query));

    const handleOpenChange = (next: boolean) => {
        setOpen(next);
        setQuery("");
        setActiveIndex(0);
    };

    const pick = (option: SelectOption) => {
        onChange(option.value);
        markSheetChanged();
        handleOpenChange(false);
    };

    const moveTo = (index: number) => {
        if (visible.length === 0) return;
        const next = Math.min(Math.max(index, 0), visible.length - 1);
        setActiveIndex(next);
        document.getElementById(`${listId}-${next}`)?.scrollIntoView({ block: "nearest" });
    };

    const handleKeyDown = (event: React.KeyboardEvent) => {
        if (event.key === "ArrowDown") moveTo(activeIndex + 1);
        else if (event.key === "ArrowUp") moveTo(activeIndex - 1);
        else if (event.key === "Enter") {
            if (visible[activeIndex]) pick(visible[activeIndex]);
        } else return;
        event.preventDefault();
    };

    return (
        <Popover open={open} onOpenChange={handleOpenChange} modal>
            <PopoverTrigger asChild>
                <Button
                    id={id}
                    type="button"
                    role="combobox"
                    aria-expanded={open}
                    aria-controls={open ? listId : undefined}
                    variant="outline"
                    disabled={disabled}
                    className="w-full justify-between bg-transparent font-normal"
                >
                    <span className={cn("truncate", !selected && "text-muted-foreground")}>
                        {selected?.label ?? t("form.patientPlaceholder")}
                    </span>
                    <ChevronDown className="size-4 text-muted-foreground" />
                </Button>
            </PopoverTrigger>
            <PopoverContent align="start" className="w-(--radix-popover-trigger-width)">
                <div className="relative">
                    <Search className="absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                        value={query}
                        onChange={(event) => {
                            setQuery(event.target.value);
                            setActiveIndex(0);
                        }}
                        onKeyDown={handleKeyDown}
                        placeholder={t("form.patientSearch")}
                        aria-label={t("form.patientSearch")}
                        aria-controls={listId}
                        aria-activedescendant={visible[activeIndex] && `${listId}-${activeIndex}`}
                        autoComplete="off"
                        className="pl-8"
                    />
                </div>
                <div id={listId} role="listbox" aria-label={t("form.patient")} className="max-h-60 overflow-y-auto">
                    {visible.map((option, index) => (
                        <div
                            key={option.value}
                            id={`${listId}-${index}`}
                            role="option"
                            aria-selected={option.value === value}
                            onClick={() => pick(option)}
                            onMouseMove={() => setActiveIndex(index)}
                            className={cn(
                                "flex cursor-pointer items-center justify-between gap-2 rounded-md px-2 py-2",
                                index === activeIndex && "bg-accent text-accent-foreground"
                            )}
                        >
                            {option.label}
                            {option.value === value && <Check className="size-4 shrink-0" />}
                        </div>
                    ))}
                </div>
                {visible.length === 0 && (
                    <p className="px-2 py-3 text-center text-muted-foreground">
                        {options.length === 0 ? t("form.noPatients") : t("form.patientNotFound")}
                    </p>
                )}
            </PopoverContent>
        </Popover>
    );
}
