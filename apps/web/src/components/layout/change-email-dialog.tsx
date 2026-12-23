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
import { createEmailSchema } from "@/features/auth/constants";
import { authErrorMessage } from "@/features/auth/error-message";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, MailCheck } from "lucide-react";
import { useState, type FormEvent } from "react";
import { useForm } from "react-hook-form";
import { Trans, useTranslation } from "react-i18next";
import * as z from "zod/v3";

type FormValues = { newEmail: string; currentPassword: string };

const DEFAULTS: FormValues = { newEmail: "", currentPassword: "" };

const ERROR_KEYS = {
    INVALID_PASSWORD: "password.wrongCurrent",
    EMAIL_IN_USE: "email.inUse",
} as const;

interface ChangeEmailDialogProps {
    currentEmail: string;
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

export function ChangeEmailDialog({ currentEmail, open, onOpenChange }: ChangeEmailDialogProps) {
    const { t } = useTranslation("perfil");
    const { t: tAuth } = useTranslation("auth");
    const [error, setError] = useState<string | null>(null);
    const [sentTo, setSentTo] = useState<string | null>(null);

    const schema = z
        .object({
            newEmail: createEmailSchema(tAuth),
            currentPassword: z.string().min(1, t("password.currentRequired")),
        })
        .refine((d) => d.newEmail.trim().toLowerCase() !== currentEmail.toLowerCase(), {
            message: t("email.sameAsCurrent"),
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
                    code && code in ERROR_KEYS
                        ? t(ERROR_KEYS[code as keyof typeof ERROR_KEYS])
                        : authErrorMessage(tAuth, { ...error, code }, t("email.failed")),
                );
                return;
            }
            setSentTo(newEmail);
        } catch (err) {
            logger.error("Erro ao pedir troca de e-mail", err);
            setError(tAuth("errors.network"));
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
                                {t("email.sentTitle")}
                            </DialogTitle>
                            <DialogDescription>
                                <Trans
                                    t={t}
                                    i18nKey="email.sentDescription"
                                    values={{ email: sentTo }}
                                    components={{ address: <strong className="text-foreground" /> }}
                                />
                            </DialogDescription>
                        </DialogHeader>
                        <p className="text-sm text-muted-foreground">
                            {t("email.sentHint", { email: currentEmail })}
                        </p>
                        <DialogFooter>
                            <Button type="button" onClick={() => handleOpenChange(false)}>
                                {t("email.gotIt")}
                            </Button>
                        </DialogFooter>
                    </div>
                ) : (
                    <form onSubmit={submit} className="space-y-4" noValidate>
                        <DialogHeader>
                            <DialogTitle>{t("email.title")}</DialogTitle>
                            <DialogDescription>
                                {t("email.description")}
                            </DialogDescription>
                        </DialogHeader>

                        {error && (
                            <p role="alert" className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
                                {error}
                            </p>
                        )}

                        <div className="space-y-2">
                            <Label htmlFor="new-email">{t("email.new")}</Label>
                            <Input id="new-email" type="email" autoComplete="email" {...register("newEmail")} />
                            {errors.newEmail && <p className="text-xs text-destructive">{errors.newEmail.message}</p>}
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="change-email-password">{t("password.current")}</Label>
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
                                {t("cancel")}
                            </Button>
                            <Button type="submit" disabled={isSubmitting}>
                                {isSubmitting && <Loader2 className="mr-2 size-4 animate-spin" />}
                                {t("email.submit")}
                            </Button>
                        </DialogFooter>
                    </form>
                )}
            </DialogContent>
        </Dialog>
    );
}
