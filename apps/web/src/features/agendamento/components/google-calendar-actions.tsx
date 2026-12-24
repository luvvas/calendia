import { useTranslation } from "react-i18next";
import { useRef, useState } from "react";
import { CalendarRange, ChevronDown, ListChecks, RefreshCw, Unplug } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { logger } from "@/lib/logger";
import { trpc, type RouterOutputs } from "@/lib/trpc";
import { cn } from "@/lib/utils";
import { getErrorMessage } from "@/utils/format";
import { useDisconnectGoogle, useSyncGoogleCalendar } from "../hooks/use-appointment-mutations";
import { GoogleReviewSheet } from "./google-review-sheet";
import { GoogleSyncPeriodDialog } from "./google-sync-period-dialog";

type Review = { id: number; pending: RouterOutputs["appointment"]["syncGoogle"]["pending"] };

export function GoogleCalendarActions() {
    const { t } = useTranslation("agendamento");
    const utils = trpc.useUtils();
    const { data: isConnectedGoogle } = trpc.appointment.isConnectedGoogle.useQuery();
    const [review, setReview] = useState<Review | null>(null);
    const [reviewOpen, setReviewOpen] = useState(false);
    const [periodOpen, setPeriodOpen] = useState(false);
    const syncGoogle = useSyncGoogleCalendar((result) => {
        setReview({ id: Date.now(), pending: result.pending });
        setReviewOpen(true);
    });

    function handleResolved(result: RouterOutputs["appointment"]["syncGoogle"]) {
        setReviewOpen(false);
        setReview(result.pending.length > 0 ? { id: Date.now(), pending: result.pending } : null);
    }
    const disconnectGoogle = useDisconnectGoogle();
    const isSyncing = syncGoogle.isPending;
    const [isConnecting, setIsConnecting] = useState(false);
    const groupRef = useRef<HTMLDivElement>(null);
    const [menuWidth, setMenuWidth] = useState<number>();

    async function connectGoogle() {
        setIsConnecting(true);
        try {
            const { url } = await utils.appointment.getGoogleAuthUrl.fetch();
            window.location.href = url;
        } catch (err) {
            logger.error("Erro ao conectar o Google Agenda", err);
            toast.error(t("google.connectError", { message: getErrorMessage(err) }));
            setIsConnecting(false);
        }
    }

    function disconnect() {
        if (window.confirm(t("google.disconnectConfirm"))) {
            setReview(null);
            disconnectGoogle.mutate();
        }
    }

    if (isConnectedGoogle) {
        return (
            <>
                <div className="flex" ref={groupRef}>
                    <Button
                        size="sm"
                        variant="outline"
                        onClick={() => syncGoogle.mutate()}
                        disabled={isSyncing}
                        className="gap-1.5 rounded-r-none"
                        id="btn-sync-google"
                    >
                        <RefreshCw className={cn("size-4", isSyncing && "animate-spin")} />
                        <span className="hidden sm:inline">{isSyncing ? t("google.syncing") : t("google.sync")}</span>
                        <span className="sm:hidden">{t("google.short")}</span>
                    </Button>
                    <DropdownMenu
                        onOpenChange={(open) => {
                            if (open) setMenuWidth(groupRef.current?.offsetWidth);
                        }}
                    >
                        <DropdownMenuTrigger asChild>
                            <Button
                                size="sm"
                                variant="outline"
                                className="rounded-l-none border-l-0 px-2"
                                aria-label={t("google.moreOptions")}
                                id="btn-google-menu"
                            >
                                <ChevronDown className="size-4" />
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="min-w-56" style={{ width: menuWidth }}>
                            {review && review.pending.length > 0 && (
                                <DropdownMenuItem onSelect={() => setReviewOpen(true)}>
                                    <ListChecks />
                                    {t("google.reviewPending")}
                                </DropdownMenuItem>
                            )}
                            <DropdownMenuItem onSelect={() => setPeriodOpen(true)}>
                                <CalendarRange />
                                {t("syncPeriod.title")}
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                                variant="destructive"
                                onSelect={disconnect}
                                disabled={disconnectGoogle.isPending}
                            >
                                <Unplug />
                                {t("google.disconnect")}
                            </DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                </div>
                <GoogleSyncPeriodDialog open={periodOpen} onOpenChange={setPeriodOpen} />
                {review && (
                    <GoogleReviewSheet
                        key={review.id}
                        pending={review.pending}
                        open={reviewOpen}
                        onOpenChange={setReviewOpen}
                        onResolved={handleResolved}
                    />
                )}
            </>
        );
    }

    if (isConnectedGoogle === false) {
        return (
            <Button
                size="sm"
                variant="outline"
                onClick={connectGoogle}
                disabled={isConnecting}
                className="gap-1.5"
                id="btn-connect-google"
            >
                <RefreshCw className={cn("size-4", isConnecting && "animate-spin")} />
                <span className="hidden sm:inline">{t("google.connect")}</span>
                <span className="sm:hidden">{t("google.connectShort")}</span>
            </Button>
        );
    }

    return null;
}
