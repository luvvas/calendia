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
import { authClient } from "@/lib/auth-client";
import { logger } from "@/lib/logger";
import { NETWORK_ERROR_MESSAGE, emailSchema } from "@/features/auth/constants";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, MailCheck } from "lucide-react";
import { useState, type FormEvent } from "react";
import { useForm } from "react-hook-form";
import * as z from "zod/v3";

type FormValues = { newEmail: string; currentPassword: string };

const DEFAULTS: FormValues = { newEmail: "", currentPassword: "" };

const ERROR_MESSAGES: Record<string, string> = {
    INVALID_PASSWORD: "A senha atual está incorreta.",
    EMAIL_IN_USE: "Este e-mail já é usado por outra conta na Calendia. Use outro endereço.",
};

interface ChangeEmailDialogProps {
    currentEmail: string;
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

export function ChangeEmailDialog({ currentEmail, open, onOpenChange }: ChangeEmailDialogProps) {
    const [error, setError] = useState<string | null>(null);
    const [sentTo, setSentTo] = useState<string | null>(null);

    const schema = z
        .object({
            newEmail: emailSchema,
            currentPassword: z.string().min(1, "Informe a senha atual"),
        })
        .refine((d) => d.newEmail.trim().toLowerCase() !== currentEmail.toLowerCase(), {
            message: "Este já é o seu e-mail de acesso",
            path: ["newEmail"],
        });

    const {
        register,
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
            setSentTo(null);
        }
        onOpenChange(next);
    };

    const onSubmit = async (data: FormValues) => {
        setError(null);
        const newEmail = data.newEmail.trim().toLowerCase();
        try {
            const { error } = await authClient.$fetch("/change-email", {
                method: "POST",
                body: {
                    newEmail,
                    currentPassword: data.currentPassword,
                    callbackURL: `${window.location.origin}/email-alterado`,
                },
            });
            if (error) {
                const code = (error as { code?: string }).code;
                setError(
                    (code && ERROR_MESSAGES[code]) ||
                        (error.status === 429 ? error.message : null) ||
                        "Não foi possível pedir a troca de e-mail. Tente novamente.",
                );
                return;
            }
            setSentTo(newEmail);
        } catch (err) {
            logger.error("Erro ao pedir troca de e-mail", err);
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
                {sentTo ? (
                    <div className="space-y-4">
                        <DialogHeader>
                            <DialogTitle className="flex items-center gap-2">
                                <MailCheck className="size-5 text-primary" />
                                Confirme no novo e-mail
                            </DialogTitle>
                            <DialogDescription>
                                Enviamos um link para <strong className="text-foreground">{sentTo}</strong>. A troca só
                                vale depois que você clicar nele, e o link expira em 1 hora.
                            </DialogDescription>
                        </DialogHeader>
                        <p className="text-sm text-muted-foreground">
                            Até lá, continue entrando com {currentEmail}. Não chegou? Confira a pasta de spam ou lixo
                            eletrônico.
                        </p>
                        <DialogFooter>
                            <Button type="button" onClick={() => handleOpenChange(false)}>
                                Entendi
                            </Button>
                        </DialogFooter>
                    </div>
                ) : (
                    <form onSubmit={submit} className="space-y-4" noValidate>
                        <DialogHeader>
                            <DialogTitle>Alterar e-mail</DialogTitle>
                            <DialogDescription>
                                O e-mail é o seu login. Vamos mandar um link de confirmação para o endereço novo e
                                avisar o atual.
                            </DialogDescription>
                        </DialogHeader>

                        {error && (
                            <p role="alert" className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
                                {error}
                            </p>
                        )}

                        <div className="space-y-2">
                            <Label htmlFor="new-email">Novo e-mail</Label>
                            <Input id="new-email" type="email" autoComplete="email" {...register("newEmail")} />
                            {errors.newEmail && <p className="text-xs text-destructive">{errors.newEmail.message}</p>}
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="change-email-password">Senha atual</Label>
                            <Input
                                id="change-email-password"
                                type="password"
                                autoComplete="current-password"
                                {...register("currentPassword")}
                            />
                            {errors.currentPassword && (
                                <p className="text-xs text-destructive">{errors.currentPassword.message}</p>
                            )}
                        </div>

                        <DialogFooter>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => handleOpenChange(false)}
                                disabled={isSubmitting}
                            >
                                Cancelar
                            </Button>
                            <Button type="submit" disabled={isSubmitting}>
                                {isSubmitting && <Loader2 className="mr-2 size-4 animate-spin" />}
                                Enviar link
                            </Button>
                        </DialogFooter>
                    </form>
                )}
            </DialogContent>
        </Dialog>
    );
}
