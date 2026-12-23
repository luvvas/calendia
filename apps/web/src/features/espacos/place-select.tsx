import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { OWN_SPACE, spaceToClinicId } from "./workspace";
import { useWorkspace } from "./use-workspace";

interface PlaceSelectProps {
    id?: string;
    "aria-label"?: string;
    clinicId: string | null | undefined;
    onChange: (clinicId: string | null) => void;
    disabled?: boolean;
    className?: string;
}

export function PlaceSelect({ id, clinicId, onChange, disabled, className, ...props }: PlaceSelectProps) {
    const { clinics, ownLabel, spaceOfPatient } = useWorkspace();
    return (
        <Select
            value={spaceOfPatient(clinicId)}
            onValueChange={(space) => onChange(spaceToClinicId(space))}
            disabled={disabled}
        >
            <SelectTrigger id={id} aria-label={props["aria-label"]} className={cn("w-full min-w-0", className)}>
                <SelectValue />
            </SelectTrigger>
            <SelectContent>
                <SelectItem value={OWN_SPACE}>{ownLabel}</SelectItem>
                {clinics.map((clinic) => (
                    <SelectItem key={clinic.id} value={clinic.id}>
                        {clinic.name}
                    </SelectItem>
                ))}
            </SelectContent>
        </Select>
    );
}
