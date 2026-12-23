import { Check, ChevronUp, type LucideIcon } from "lucide-react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { logger } from "@/lib/logger";
import { cn } from "@/lib/utils";
import type { LocalDevice } from "../hooks/use-local-media";

interface DeviceControlProps {
    device: LocalDevice;
    onIcon: LucideIcon;
    offIcon: LucideIcon;
    title: string;
    emptyLabel: string;
    fallbackLabel: (id: string) => string;
    onSwitch?: (deviceId: string) => Promise<void>;
}

export function DeviceControl({
    device,
    onIcon: OnIcon,
    offIcon: OffIcon,
    title,
    emptyLabel,
    fallbackLabel,
    onSwitch,
}: DeviceControlProps) {
    const { t } = useTranslation("consulta");
    const stateClass = device.enabled
        ? "bg-zinc-800 hover:bg-zinc-700 text-white"
        : "bg-red-900/80 hover:bg-red-900 text-red-300";

    const switchTo = (deviceId: string) => {
        onSwitch?.(deviceId).catch((error) => {
            logger.error("Erro ao trocar dispositivo de mídia", error);
            toast.error(t("errors.switchDevice"));
        });
    };

    return (
        <div className="flex rounded-full overflow-hidden">
            <Button
                variant="secondary"
                size="lg"
                onClick={device.toggle}
                className={cn("rounded-l-full rounded-r-none px-4 border-r border-zinc-600", stateClass)}
            >
                {device.enabled ? <OnIcon className="size-5" /> : <OffIcon className="size-5" />}
            </Button>
            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <Button
                        variant="secondary"
                        size="lg"
                        className={cn("rounded-l-none rounded-r-full px-2", stateClass)}
                    >
                        <ChevronUp className="size-3.5" />
                    </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent side="top" className="bg-zinc-900 border-zinc-700 text-white min-w-52">
                    <DropdownMenuLabel className="text-zinc-400">{title}</DropdownMenuLabel>
                    <DropdownMenuSeparator className="bg-zinc-700" />
                    {device.devices.length === 0 ? (
                        <DropdownMenuItem disabled className="text-zinc-500">
                            {emptyLabel}
                        </DropdownMenuItem>
                    ) : (
                        device.devices.map(({ deviceId, label }) => (
                            <DropdownMenuItem
                                key={deviceId}
                                onClick={() => switchTo(deviceId)}
                                className="hover:bg-zinc-800 cursor-pointer gap-2"
                            >
                                <Check
                                    className={cn(
                                        "size-3.5",
                                        deviceId === device.activeDeviceId ? "opacity-100" : "opacity-0"
                                    )}
                                />
                                {label || fallbackLabel(deviceId.slice(0, 8))}
                            </DropdownMenuItem>
                        ))
                    )}
                </DropdownMenuContent>
            </DropdownMenu>
        </div>
    );
}
