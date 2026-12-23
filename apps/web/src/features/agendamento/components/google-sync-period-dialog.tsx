import { useTranslation } from "react-i18next";
import { useState, type FormEvent } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { trpc } from "@/lib/trpc";

interface GoogleSyncPeriodDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

function parseDays(value: string, min: number): number | null {
    if (!/^\d+$/.test(value)) return null;
    const days = Number(value);
    return days >= min && days <= 365 ? days : null;
}

export function GoogleSyncPeriodDialog({ open, onOpenChange }: GoogleSyncPeriodDialogProps) {
    const { t } = useTranslation("agendamento");
    const { data: profile } = trpc.psychologist.me.useQuery(undefined, { enabled: open });

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>{t("syncPeriod.title")}</DialogTitle>
                    <DialogDescription>
                        {t("syncPeriod.description")}
                    </DialogDescription>
                </DialogHeader>
                {profile ? (
                    <GoogleSyncPeriodForm
                        initialBack={profile.googleSyncDaysBack}
                        initialAhead={profile.googleSyncDaysAhead}
                        onDone={() => onOpenChange(false)}
                    />
                ) : (
                    <div className="flex h-24 items-center justify-center">
                        <Loader2 className="size-5 animate-spin text-muted-foreground" />
                    </div>
                )}
            </DialogContent>
        </Dialog>
    );
}

function GoogleSyncPeriodForm({
    initialBack,
    initialAhead,
    onDone,
}: {
    initialBack: number;
    initialAhead: number;
    onDone: () => void;
}) {
    const { t } = useTranslation("agendamento");
    const utils = trpc.useUtils();
    const [back, setBack] = useState(String(initialBack));
    const [ahead, setAhead] = useState(String(initialAhead));
    const daysBack = parseDays(back, 0);
    const daysAhead = parseDays(ahead, 1);

    const save = trpc.psychologist.updateProfile.useMutation({
        onSuccess: () => {
            toast.success(t("syncPeriod.saved"));
            utils.psychologist.me.invalidate();
            onDone();
        },
        onError: (err) => toast.error(t("syncPeriod.saveError", { message: err.message })),
    });

    function submit(event: FormEvent) {
        event.preventDefault();
        if (daysBack === null || daysAhead === null) return;
        save.mutate({ googleSyncDaysBack: daysBack, googleSyncDaysAhead: daysAhead });
    }

    return (
        <form onSubmit={submit} className="flex flex-col gap-4">
            <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                    <Label htmlFor="googleSyncDaysBack">{t("syncPeriod.daysBack")}</Label>
                    <Input
                        id="googleSyncDaysBack"
                        type="number"
                        inputMode="numeric"
                        min={0}
                        max={365}
                        value={back}
                        onChange={(e) => setBack(e.target.value)}
                        aria-invalid={daysBack === null}
                    />
                    {daysBack === null && <p className="text-xs text-destructive">{t("syncPeriod.range", { min: 0, max: 365 })}</p>}
                </div>
                <div className="space-y-2">
                    <Label htmlFor="googleSyncDaysAhead">{t("syncPeriod.daysAhead")}</Label>
                    <Input
                        id="googleSyncDaysAhead"
                        type="number"
                        inputMode="numeric"
                        min={1}
                        max={365}
                        value={ahead}
                        onChange={(e) => setAhead(e.target.value)}
                        aria-invalid={daysAhead === null}
                    />
                    {daysAhead === null && <p className="text-xs text-destructive">{t("syncPeriod.range", { min: 1, max: 365 })}</p>}
                </div>
            </div>
            <DialogFooter>
                <Button type="button" variant="outline" onClick={onDone} disabled={save.isPending}>
                    {t("actions.cancel")}
                </Button>
                <Button type="submit" disabled={daysBack === null || daysAhead === null || save.isPending}>
                    {save.isPending && <Loader2 className="mr-2 size-4 animate-spin" />}
                    {t("actions.save")}
                </Button>
            </DialogFooter>
        </form>
    );
}
