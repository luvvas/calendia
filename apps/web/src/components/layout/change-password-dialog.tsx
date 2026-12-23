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
import { createPasswordSchema } from "@/features/auth/constants";
import { authErrorMessage } from "@/features/auth/error-message";
import { zodResolver } from "@hookform/resolvers/zod";
import type { TFunction } from "i18next";
import { Loader2 } from "lucide-react";
import { useMemo, useState, type FormEvent } from "react";
import { Controller, useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import * as z from "zod/v3";

const createPasswordFormSchema = (t: TFunction<"perfil">, tAuth: TFunction<"auth">) =>
    z
        .object({
            currentPassword: z.string().min(1, t("password.currentRequired")),
            newPassword: createPasswordSchema(tAuth),
            confirmPassword: z.string().min(1, t("password.confirmRequired")),
            revokeOtherSessions: z.boolean(),
        })
        .refine((d) => d.newPassword === d.confirmPassword, {
            message: tAuth("validation.passwordMismatch"),
            path: ["confirmPassword"],
        })
        .refine((d) => d.newPassword !== d.currentPassword, {
            message: t("password.sameAsCurrent"),
            path: ["newPassword"],
        });

type FormValues = z.infer<ReturnType<typeof createPasswordFormSchema>>;

const DEFAULTS: FormValues = {
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
    revokeOtherSessions: true,
};

const ERROR_KEYS = {
    INVALID_PASSWORD: "password.wrongCurrent",
    PASSWORD_TOO_SHORT: "password.tooShort",
    PASSWORD_TOO_LONG: "password.tooLong",
    CREDENTIAL_ACCOUNT_NOT_FOUND: "password.noPassword",
} as const;

interface ChangePasswordDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

export function ChangePasswordDialog({ open, onOpenChange }: ChangePasswordDialogProps) {
    const { t } = useTranslation("perfil");
    const { t: tAuth } = useTranslation("auth");
    const [error, setError] = useState<string | null>(null);
    const schema = useMemo(() => createPasswordFormSchema(t, tAuth), [t, tAuth]);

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
                    error.code && error.code in ERROR_KEYS
                        ? t(ERROR_KEYS[error.code as keyof typeof ERROR_KEYS])
                        : authErrorMessage(tAuth, error, t("password.failed")),
                );
                return;
            }
            toast.success(
                data.revokeOtherSessions
                    ? t("password.changedAndRevoked")
                    : t("password.changed"),
            );
            reset(DEFAULTS);
            onOpenChange(false);
        } catch (err) {
            logger.error("Erro ao alterar senha", err);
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
                <form onSubmit={submit} className="space-y-4" noValidate>
                    <DialogHeader>
                        <DialogTitle>{t("password.title")}</DialogTitle>
                        <DialogDescription>
                            {t("password.description")}
                        </DialogDescription>
                    </DialogHeader>

                    {error && (
                        <p role="alert" className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
                            {error}
                        </p>
                    )}

                    <div className="space-y-2">
                        <Label htmlFor="current-password">{t("password.current")}</Label>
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
                        <Label htmlFor="new-password">{t("password.new")}</Label>
                        <Input id="new-password" type="password" autoComplete="new-password" {...register("newPassword")} />
                        {errors.newPassword && <p className="text-xs text-destructive">{errors.newPassword.message}</p>}
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="confirm-new-password">{t("password.confirm")}</Label>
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
                                {t("password.revokeOthers")}
                            </Label>
                            <p className="text-xs text-muted-foreground">
                                {t("password.revokeOthersHint")}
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
                            {t("cancel")}
                        </Button>
                        <Button type="submit" disabled={isSubmitting}>
                            {isSubmitting && <Loader2 className="mr-2 size-4 animate-spin" />}
                            {t("password.title")}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
