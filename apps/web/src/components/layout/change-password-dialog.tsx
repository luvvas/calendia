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
import { Switch } from "@/components/ui/switch";
import { changePassword } from "@/lib/auth-client";
import { logger } from "@/lib/logger";
import { NETWORK_ERROR_MESSAGE, passwordSchema } from "@/features/auth/constants";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import * as z from "zod/v3";

const schema = z
    .object({
        currentPassword: z.string().min(1, "Informe a senha atual"),
        newPassword: passwordSchema,
        confirmPassword: z.string().min(1, "Confirme a nova senha"),
        revokeOtherSessions: z.boolean(),
    })
    .refine((d) => d.newPassword === d.confirmPassword, {
        message: "As senhas não coincidem",
        path: ["confirmPassword"],
    })
    .refine((d) => d.newPassword !== d.currentPassword, {
        message: "A nova senha precisa ser diferente da atual",
        path: ["newPassword"],
    });

type FormValues = z.infer<typeof schema>;

const DEFAULTS: FormValues = {
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
    revokeOtherSessions: true,
};

const ERROR_MESSAGES: Record<string, string> = {
    INVALID_PASSWORD: "A senha atual está incorreta.",
    PASSWORD_TOO_SHORT: "A nova senha deve ter pelo menos 8 caracteres.",
    PASSWORD_TOO_LONG: "A nova senha é longa demais.",
    CREDENTIAL_ACCOUNT_NOT_FOUND: "Esta conta não tem senha cadastrada.",
};

interface ChangePasswordDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

export function ChangePasswordDialog({ open, onOpenChange }: ChangePasswordDialogProps) {
    const [error, setError] = useState<string | null>(null);

    const {
        register,
        control,
        handleSubmit,
        reset,
        formState: { errors, isSubmitting },
    } = useForm<FormValues>({
        resolver: zodResolver(schema),
        defaultValues: DEFAULTS,
    });

    const handleOpenChange = (next: boolean) => {
        if (isSubmitting) return;
        if (!next) {
            reset(DEFAULTS);
            setError(null);
        }
        onOpenChange(next);
    };

    const onSubmit = async (data: FormValues) => {
        setError(null);
        try {
            const { error } = await changePassword({
                currentPassword: data.currentPassword,
                newPassword: data.newPassword,
                revokeOtherSessions: data.revokeOtherSessions,
            });
            if (error) {
                setError(
                    (error.code && ERROR_MESSAGES[error.code]) ||
                        (error.status === 429 ? error.message : null) ||
                        "Não foi possível alterar a senha. Tente novamente.",
                );
                return;
            }
            toast.success(
                data.revokeOtherSessions
                    ? "Senha alterada. Os outros dispositivos foram desconectados."
                    : "Senha alterada.",
            );
            reset(DEFAULTS);
            onOpenChange(false);
        } catch (err) {
            logger.error("Erro ao alterar senha", err);
            setError(NETWORK_ERROR_MESSAGE);
        }
    };

    const submit = (event: FormEvent<HTMLFormElement>) => {
        event.stopPropagation();
        void handleSubmit(onSubmit)(event);
    };

    return (
        <Dialog open={open} onOpenChange={handleOpenChange}>
            <DialogContent showCloseButton={!isSubmitting}>
                <form onSubmit={submit} className="space-y-4" noValidate>
                    <DialogHeader>
                        <DialogTitle>Alterar senha</DialogTitle>
                        <DialogDescription>
                            Confirme a senha atual e escolha uma nova, com pelo menos 8 caracteres.
                        </DialogDescription>
                    </DialogHeader>

                    {error && (
                        <p role="alert" className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
                            {error}
                        </p>
                    )}

                    <div className="space-y-2">
                        <Label htmlFor="current-password">Senha atual</Label>
                        <Input
                            id="current-password"
                            type="password"
                            autoComplete="current-password"
                            {...register("currentPassword")}
                        />
                        {errors.currentPassword && (
                            <p className="text-xs text-destructive">{errors.currentPassword.message}</p>
                        )}
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="new-password">Nova senha</Label>
                        <Input id="new-password" type="password" autoComplete="new-password" {...register("newPassword")} />
                        {errors.newPassword && <p className="text-xs text-destructive">{errors.newPassword.message}</p>}
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="confirm-new-password">Confirmar nova senha</Label>
                        <Input
                            id="confirm-new-password"
                            type="password"
                            autoComplete="new-password"
                            {...register("confirmPassword")}
                        />
                        {errors.confirmPassword && (
                            <p className="text-xs text-destructive">{errors.confirmPassword.message}</p>
                        )}
                    </div>

                    <div className="flex items-center justify-between gap-3 rounded-lg border p-3">
                        <div className="space-y-0.5">
                            <Label htmlFor="revoke-other-sessions" className="text-sm font-medium">
                                Sair dos outros dispositivos
                            </Label>
                            <p className="text-xs text-muted-foreground">
                                Encerra as sessões abertas em outros navegadores e celulares.
                            </p>
                        </div>
                        <Controller
                            control={control}
                            name="revokeOtherSessions"
                            render={({ field }) => (
                                <Switch
                                    id="revoke-other-sessions"
                                    checked={field.value}
                                    onCheckedChange={field.onChange}
                                    disabled={isSubmitting}
                                />
                            )}
                        />
                    </div>

                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={() => handleOpenChange(false)} disabled={isSubmitting}>
                            Cancelar
                        </Button>
                        <Button type="submit" disabled={isSubmitting}>
                            {isSubmitting && <Loader2 className="mr-2 size-4 animate-spin" />}
                            Alterar senha
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
