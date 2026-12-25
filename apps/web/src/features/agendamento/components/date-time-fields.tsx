import { useTranslation } from "react-i18next";
import { Controller, type Control, type FieldErrors } from "react-hook-form";
import { Label } from "@/components/ui/label";
import { DatePicker } from "@/components/date-picker";
import { TimeInput } from "@/components/time-input";
import type { AppointmentFormValues } from "../appointment-schema";
import { FieldError } from "./form-select-field";

interface DateTimeFieldsProps {
    control: Control<AppointmentFormValues>;
    errors: FieldErrors<AppointmentFormValues>;
    disabled: boolean;
    onStartChange: (next: string, onChange: (v: string) => void) => void;
    onEndChange: (next: string, onChange: (v: string) => void) => void;
}

export function DateTimeFields({ control, errors, disabled, onStartChange, onEndChange }: DateTimeFieldsProps) {
    const { t } = useTranslation("agendamento");
    return (
        <div className="grid grid-cols-2 items-start gap-2 min-[380px]:grid-cols-[minmax(0,1fr)_4.25rem_4.25rem] sm:grid-cols-3 sm:gap-3">
            <div className="col-span-2 grid gap-2 min-[380px]:col-span-1">
                <Label htmlFor="date">{t("form.date")}</Label>
                <Controller
                    name="date"
                    control={control}
                    render={({ field }) => (
                        <DatePicker date={field.value} setDate={field.onChange} id="date" disabled={disabled} />
                    )}
                />
                <FieldError message={errors.date?.message} />
            </div>
            <div className="grid gap-2">
                <Label htmlFor="startTime">{t("form.start")}</Label>
                <Controller
                    name="startTime"
                    control={control}
                    render={({ field }) => (
                        <TimeInput
                            id="startTime"
                            disabled={disabled}
                            {...field}
                            onChange={(v) => onStartChange(v, field.onChange)}
                        />
                    )}
                />
                <FieldError message={errors.startTime?.message} />
            </div>
            <div className="grid gap-2">
                <Label htmlFor="endTime">{t("form.end")}</Label>
                <Controller
                    name="endTime"
                    control={control}
                    render={({ field }) => (
                        <TimeInput
                            id="endTime"
                            disabled={disabled}
                            {...field}
                            onChange={(v) => onEndChange(v, field.onChange)}
                        />
                    )}
                />
                <FieldError message={errors.endTime?.message} />
            </div>
        </div>
    );
}
