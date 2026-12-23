import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import type { TFunction } from "i18next";
import { Loader2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod/v3";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { requestPasswordReset } from "@/lib/auth-client";
import { logger } from "@/lib/logger";
import { createEmailSchema } from "../constants";
import { authErrorMessage } from "../error-message";
import { AuthErrorBanner } from "./auth-shell";

const createForgotSchema = (t: TFunction<"auth">) =>
    z.object({
        email: createEmailSchema(t),
    });

type ForgotFormValues = z.infer<ReturnType<typeof createForgotSchema>>;

interface ForgotPasswordFormProps {
    onSent: () => void;
}

export function ForgotPasswordForm({ onSent }: ForgotPasswordFormProps) {
    const { t } = useTranslation("auth");
    const [error, setError] = useState<string | null>(null);
    const schema = useMemo(() => createForgotSchema(t), [t]);

    const {
        register,
        handleSubmit,
        formState: { errors, isSubmitting },
    } = useForm<ForgotFormValues>({
        resolver: zodResolver(schema),
        defaultValues: { email: "" },
    });

    const onSubmit = async (data: ForgotFormValues) => {
        setError(null);
        try {
            const { error } = await requestPasswordReset({
                email: data.email,
                redirectTo: `${window.location.origin}/redefinir-senha`,
            });
            if (error) {
                setError(authErrorMessage(t, error, t("forgot.failed")));
                return;
            }
            onSent();
        } catch (err) {
            logger.error("Erro ao solicitar redefinição de senha", err);
            setError(t("errors.network"));
        }
    };

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <AuthErrorBanner message={error} />
            <div className="space-y-2">
                <Label htmlFor="forgot-email">{t("email")}</Label>
                <Input
                    id="forgot-email"
                    type="email"
                    placeholder={t("emailPlaceholder")}
                    disabled={isSubmitting}
                    {...register("email")}
                />
                {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
            </div>
            <Button type="submit" className="w-full" disabled={isSubmitting}>
                {isSubmitting && <Loader2 className="mr-2 size-4 animate-spin" />}
                {t("forgot.submit")}
            </Button>
        </form>
    );
}
