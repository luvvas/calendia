import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface EmptyArtProps {
    icon: LucideIcon;
    iconClassName: string;
    art?: ReactNode;
    className?: string;
}

export function EmptyArt({ icon: Icon, iconClassName, art, className }: EmptyArtProps) {
    if (!art) return <Icon className={iconClassName} />;
    return (
        <>
            <div data-slot="illustration" className={cn("mb-4 in-data-[no-illustrations]:hidden", className)}>
                {art}
            </div>
            <Icon className={cn("hidden in-data-[no-illustrations]:block", iconClassName)} />
        </>
    );
}
