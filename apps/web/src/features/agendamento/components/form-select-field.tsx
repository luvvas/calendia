import { Controller, type Control } from "react-hook-form";
import { Label } from "@/components/ui/label";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import type { AppointmentFormValues, SelectOption } from "../appointment-schema";

type SelectFieldName = "type" | "sessionType" | "status";

interface FormSelectFieldProps {
    control: Control<AppointmentFormValues>;
    name: SelectFieldName;
    label: string;
    placeholder: string;
    options: readonly SelectOption[];
    disabled: boolean;
}

export function FormSelectField({
    control,
    name,
    label,
    placeholder,
    options,
    disabled,
}: FormSelectFieldProps) {
    return (
        <div className="grid min-w-0 gap-2">
            <Label htmlFor={name}>{label}</Label>
            <Controller
                name={name}
                control={control}
                render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange} disabled={disabled}>
                        <SelectTrigger id={name} className="w-full min-w-0">
                            <SelectValue placeholder={placeholder} />
                        </SelectTrigger>
                        <SelectContent>
                            {options.map((option) => (
                                <SelectItem key={option.value} value={option.value}>
                                    {option.label}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                )}
            />
        </div>
    );
}

export function FieldError({ message }: { message?: string }) {
    if (!message) return null;
    return <p className="text-xs text-destructive">{message}</p>;
}
