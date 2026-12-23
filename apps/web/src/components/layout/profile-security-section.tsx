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
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { ChangePasswordDialog } from "./change-password-dialog";

export function ProfileSecuritySection() {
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
            toast.error(`Erro ao excluir conta: ${err.message}`);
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
                toast.error(body?.message ?? "Erro ao exportar dados. Tente novamente.");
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
            toast.success("Dados exportados com sucesso!");
        } catch (err) {
            logger.error("Erro ao exportar dados", err);
            toast.error("Erro ao exportar dados. Tente novamente.");
        } finally {
            setIsExporting(false);
        }
    };

    return (
        <>
            <div className="border rounded-lg p-4 space-y-3">
                <p className="text-sm font-medium">Senha</p>
                <p className="text-xs text-muted-foreground leading-relaxed">
                    Troque a senha de acesso. Você vai precisar confirmar a senha atual.
                </p>
                <Button type="button" variant="outline" size="sm" onClick={() => setPasswordDialogOpen(true)}>
                    <KeyRound className="mr-2 size-4" />
                    Alterar senha
                </Button>
                <ChangePasswordDialog open={passwordDialogOpen} onOpenChange={setPasswordDialogOpen} />
            </div>

            <div className="border rounded-lg p-4 space-y-3">
                <p className="text-sm font-medium">Exportar meus dados</p>
                <p className="text-xs text-muted-foreground leading-relaxed">
                    Baixe uma cópia de todos os seus dados em um arquivo .zip: pacientes, prontuários,
                    documentos, transações e agendamentos em JSON, mais os PDFs anexados.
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
                    {isExporting ? "Exportando..." : "Exportar meus dados"}
                </Button>
            </div>

            <div className="border border-destructive/40 rounded-lg p-4 space-y-3">
                <div className="flex items-center gap-2 text-destructive">
                    <TriangleAlert className="size-4 shrink-0" />
                    <span className="text-sm font-semibold">Zona de Perigo</span>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                    A exclusão da sua conta é permanente e não pode ser desfeita. Todos os seus dados
                    serão removidos: pacientes, prontuários, documentos, transações financeiras e
                    agendamentos.
                </p>
                <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
                    <DialogTrigger asChild>
                        <Button type="button" variant="destructive" size="sm">
                            Excluir minha conta
                        </Button>
                    </DialogTrigger>
                    <DialogContent showCloseButton={!isDeletingAccount}>
                        <DialogHeader>
                            <DialogTitle>Excluir conta permanentemente?</DialogTitle>
                            <DialogDescription>
                                Esta ação não pode ser desfeita. Os seguintes dados serão removidos
                                definitivamente:
                            </DialogDescription>
                        </DialogHeader>
                        <ul className="text-sm text-muted-foreground space-y-1 pl-4 list-disc">
                            <li>Sua conta e dados de perfil</li>
                            <li>Todos os pacientes cadastrados</li>
                            <li>Prontuários e registros clínicos</li>
                            <li>Documentos e arquivos</li>
                            <li>Transações financeiras</li>
                            <li>Agendamentos e sessões de vídeo</li>
                        </ul>
                        <DialogFooter>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setDeleteDialogOpen(false)}
                                disabled={isDeletingAccount}
                            >
                                Cancelar
                            </Button>
                            <Button
                                type="button"
                                variant="destructive"
                                onClick={() => deleteAccountMutation.mutate()}
                                disabled={isDeletingAccount}
                            >
                                {isDeletingAccount && <Loader2 className="mr-2 size-4 animate-spin" />}
                                Excluir permanentemente
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
            </div>
        </>
    );
}
