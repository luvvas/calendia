import { localeHeader } from "@/i18n/format";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import { logger } from "@/lib/logger";
import { signOutAndReset } from "@/lib/session";
import { trpc } from "@/lib/trpc";
import { Download, KeyRound, Loader2, TriangleAlert } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { ChangePasswordDialog } from "./change-password-dialog";

const DELETED_ITEMS = ["account", "patients", "records", "documents", "transactions", "appointments"] as const;

export function ProfileSecuritySection() {
    const { t } = useTranslation("perfil");
    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
    const [passwordDialogOpen, setPasswordDialogOpen] = useState(false);
    const navigate = useNavigate();

    const [isExporting, setIsExporting] = useState(false);

    const deleteAccountMutation = trpc.psychologist.deleteAccount.useMutation({
        onSuccess: async () => {
            await signOutAndReset();
            navigate("/", { replace: true });
        },
        onError: (err) => {
            toast.error(t("security.deleteError", { message: err.message }));
        },
    });
    const isDeletingAccount = deleteAccountMutation.isPending;

    const handleExport = async () => {
        setIsExporting(true);
        try {
            const response = await fetch(`${import.meta.env.VITE_API_URL || ""}/api/account/export`, {
                headers: localeHeader(),
                credentials: "include",
            });
            if (!response.ok) {
                const body = await response.json().catch(() => null);
                toast.error(body?.message ?? t("security.exportError"));
                return;
            }
            const blob = await response.blob();
            const fileName =
                /filename="([^"]+)"/.exec(response.headers.get("content-disposition") ?? "")?.[1] ??
                `calendia-export-${new Date().toISOString().slice(0, 10)}.zip`;
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = fileName;
            a.click();
            setTimeout(() => URL.revokeObjectURL(url), 0);
            toast.success(t("security.exported"));
        } catch (err) {
            logger.error("Erro ao exportar dados", err);
            toast.error(t("security.exportError"));
        } finally {
            setIsExporting(false);
        }
    };

    return (
        <>
            <div className="border rounded-lg p-4 space-y-3">
                <p className="text-sm font-medium">{t("security.passwordTitle")}</p>
                <p className="text-xs text-muted-foreground leading-relaxed">
                    {t("security.passwordDescription")}
                </p>
                <Button type="button" variant="outline" size="sm" onClick={() => setPasswordDialogOpen(true)}>
                    <KeyRound className="mr-2 size-4" />
                    {t("password.title")}
                </Button>
                <ChangePasswordDialog open={passwordDialogOpen} onOpenChange={setPasswordDialogOpen} />
            </div>

            <div className="border rounded-lg p-4 space-y-3">
                <p className="text-sm font-medium">{t("security.exportTitle")}</p>
                <p className="text-xs text-muted-foreground leading-relaxed">
                    {t("security.exportDescription")}
                </p>
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleExport}
                    disabled={isExporting}
                >
                    {isExporting
                        ? <Loader2 className="mr-2 size-4 animate-spin" />
                        : <Download className="mr-2 size-4" />}
                    {isExporting ? t("security.exporting") : t("security.exportTitle")}
                </Button>
            </div>

            <div className="border border-destructive/40 rounded-lg p-4 space-y-3">
                <div className="flex items-center gap-2 text-destructive">
                    <TriangleAlert className="size-4 shrink-0" />
                    <span className="text-sm font-semibold">{t("security.dangerZone")}</span>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                    {t("security.deleteDescription")}
                </p>
                <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
                    <DialogTrigger asChild>
                        <Button type="button" variant="destructive" size="sm">
                            {t("security.deleteAccount")}
                        </Button>
                    </DialogTrigger>
                    <DialogContent showCloseButton={!isDeletingAccount}>
                        <DialogHeader>
                            <DialogTitle>{t("security.deleteTitle")}</DialogTitle>
                            <DialogDescription>
                                {t("security.deleteWarning")}
                            </DialogDescription>
                        </DialogHeader>
                        <ul className="text-sm text-muted-foreground space-y-1 pl-4 list-disc">
                            {DELETED_ITEMS.map((item) => (
                                <li key={item}>{t(`security.deleteItems.${item}`)}</li>
                            ))}
                        </ul>
                        <DialogFooter>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setDeleteDialogOpen(false)}
                                disabled={isDeletingAccount}
                            >
                                {t("cancel")}
                            </Button>
                            <Button
                                type="button"
                                variant="destructive"
                                onClick={() => deleteAccountMutation.mutate()}
                                disabled={isDeletingAccount}
                            >
                                {isDeletingAccount && <Loader2 className="mr-2 size-4 animate-spin" />}
                                {t("security.deleteConfirm")}
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
            </div>
        </>
    );
}
