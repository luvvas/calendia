import { Controller, useWatch, type Control, type FieldErrors } from "react-hook-form";
import { DatePicker } from "@/components/date-picker";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import type { AppointmentFormValues } from "../appointment-schema";
import { MAX_SERIES_WEEKS } from "../lib/series";
import { FieldError } from "./form-select-field";

interface RepeatFieldsProps {
    control: Control<AppointmentFormValues>;
    errors: FieldErrors<AppointmentFormValues>;
    disabled: boolean;
}

const MODES: { value: AppointmentFormValues["repeatMode"]; label: string }[] = [
    { value: "count", label: "Por semanas" },
    { value: "until", label: "Até uma data" },
];

export function RepeatFields({ control, errors, disabled }: RepeatFieldsProps) {
    const [repeat, repeatMode] = useWatch({ control, name: ["repeat", "repeatMode"] });

    return (
        <div className="space-y-3 rounded-lg border p-3">
            <div className="flex items-center justify-between gap-3">
                <div className="space-y-0.5">
                    <Label htmlFor="repeat" className="text-sm font-medium">
                        Repetir toda semana
                    </Label>
                    <p className="text-xs text-muted-foreground">
                        Cria uma sessão por semana, no mesmo dia e horário
                    </p>
                </div>
                <Controller
                    name="repeat"
                    control={control}
                    render={({ field }) => (
                        <Switch id="repeat" checked={field.value} onCheckedChange={field.onChange} disabled={disabled} />
                    )}
                />
            </div>

            {repeat && (
                <div className="space-y-3">
                    <Controller
                        name="repeatMode"
                        control={control}
                        render={({ field }) => (
                            <div role="radiogroup" aria-label="Como a série termina" className="grid grid-cols-2 gap-1.5">
                                {MODES.map((mode) => (
                                    <button
                                        key={mode.value}
                                        type="button"
                                        role="radio"
                                        aria-checked={field.value === mode.value}
                                        disabled={disabled}
                                        onClick={() => field.onChange(mode.value)}
                                        className={cn(
                                            "rounded-md border px-2 py-1.5 text-xs font-medium transition-colors",
                                            field.value === mode.value
                                                ? "border-primary bg-primary text-primary-foreground"
                                                : "hover:border-primary hover:text-primary"
                                        )}
                                    >
                                        {mode.label}
                                    </button>
                                ))}
                            </div>
                        )}
                    />

                    {repeatMode === "count" ? (
                        <div className="grid gap-2">
                            <Label htmlFor="repeatCount">Número de semanas</Label>
                            <Controller
                                name="repeatCount"
                                control={control}
                                render={({ field }) => (
                                    <Input
                                        id="repeatCount"
                                        type="number"
                                        inputMode="numeric"
                                        min={1}
                                        max={MAX_SERIES_WEEKS}
                                        disabled={disabled}
                                        value={Number.isNaN(field.value) ? "" : field.value}
                                        onChange={(e) => field.onChange(e.target.valueAsNumber)}
                                        onBlur={field.onBlur}
                                    />
                                )}
                            />
                            <FieldError message={errors.repeatCount?.message} />
                        </div>
                    ) : (
                        <div className="grid gap-2">
                            <Label htmlFor="repeatUntil">Última sessão até</Label>
                            <Controller
                                name="repeatUntil"
                                control={control}
                                render={({ field }) => (
                                    <DatePicker date={field.value} setDate={field.onChange} id="repeatUntil" disabled={disabled} />
                                )}
                            />
                            <FieldError message={errors.repeatUntil?.message} />
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
