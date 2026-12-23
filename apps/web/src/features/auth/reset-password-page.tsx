import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import type { TFunction } from "i18next";
import { Link, useSearchParams } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod/v3";
import { toast } from "sonner";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { resetPassword } from "@/lib/auth-client";
import { logger } from "@/lib/logger";
import { AuthErrorBanner, AuthShell } from "./components/auth-shell";
import { createPasswordSchema } from "./constants";
import { authErrorMessage } from "./error-message";

const createResetSchema = (t: TFunction<"auth">) =>
    z
        .object({
            newPassword: createPasswordSchema(t),
            confirmPassword: z.string().min(1, t("validation.confirmPassword")),
        })
        .refine((d) => d.newPassword === d.confirmPassword, {
            message: t("validation.passwordMismatch"),
            path: ["confirmPassword"],
        });

type FormValues = z.infer<ReturnType<typeof createResetSchema>>;

function LoginLinkButton({ variant }: { variant?: "default" | "outline" }) {
    const { t } = useTranslation("auth");
    return (
        <Button asChild variant={variant} className="w-full">
            <Link to="/login">{t("goToLogin")}</Link>
        </Button>
    );
}

function ResetPasswordForm({ token, onDone }: { token: string; onDone: () => void }) {
    const { t } = useTranslation("auth");
    const [error, setError] = useState<string | null>(null);
    const schema = useMemo(() => createResetSchema(t), [t]);

    const {
        register,
        handleSubmit,
        formState: { errors, isSubmitting },
    } = useForm<FormValues>({
        resolver: zodResolver(schema),
        defaultValues: { newPassword: "", confirmPassword: "" },
    });

    const onSubmit = async (data: FormValues) => {
        setError(null);
        try {
            const { error } = await resetPassword({ newPassword: data.newPassword, token });
            if (error) {
                setError(authErrorMessage(t, error, t("errors.resetFailed")));
                return;
            }
            toast.success(t("reset.success"));
            onDone();
        } catch (err) {
            logger.error("Erro ao redefinir senha", err);
            setError(t("errors.network"));
        }
    };

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <AuthErrorBanner message={error} />
            <div className="space-y-2">
                <Label htmlFor="new-password">{t("reset.newPassword")}</Label>
                <Input
                    id="new-password"
                    type="password"
                    disabled={isSubmitting}
                    {...register("newPassword")}
                />
                {errors.newPassword && <p className="text-xs text-destructive">{errors.newPassword.message}</p>}
            </div>
            <div className="space-y-2">
                <Label htmlFor="confirm-password">{t("reset.confirmPassword")}</Label>
                <Input
                    id="confirm-password"
                    type="password"
                    disabled={isSubmitting}
                    {...register("confirmPassword")}
                />
                {errors.confirmPassword && <p className="text-xs text-destructive">{errors.confirmPassword.message}</p>}
            </div>
            <Button type="submit" className="w-full" disabled={isSubmitting}>
                {isSubmitting && <Loader2 className="mr-2 size-4 animate-spin" />}
                {t("reset.submit")}
            </Button>
        </form>
    );
}

export function ResetPasswordPage() {
    const { t } = useTranslation("auth");
    const [searchParams] = useSearchParams();
    const token = searchParams.get("token") ?? "";
    const [done, setDone] = useState(false);

    if (!token) {
        return (
            <AuthShell
                title={t("reset.invalidTitle")}
                description={t("reset.invalidDescription")}
            >
                <LoginLinkButton variant="outline" />
            </AuthShell>
        );
    }

    return (
        <AuthShell
            title={t("reset.title")}
            description={done ? t("reset.doneDescription") : t("reset.description")}
        >
            {done ? <LoginLinkButton /> : <ResetPasswordForm token={token} onDone={() => setDone(true)} />}
        </AuthShell>
    );
}
