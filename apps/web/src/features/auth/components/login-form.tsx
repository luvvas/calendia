import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import type { TFunction } from "i18next";
import { useNavigate } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod/v3";
import { toast } from "sonner";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { signIn } from "@/lib/auth-client";
import { logger } from "@/lib/logger";
import { queryClient } from "@/lib/query-client";
import { useRedirectAfterLogin } from "../use-redirect-after-login";
import { createEmailSchema, createPasswordSchema } from "../constants";
import { authErrorMessage } from "../error-message";
import { AuthErrorBanner } from "./auth-shell";

const createLoginSchema = (t: TFunction<"auth">) =>
    z.object({
        email: createEmailSchema(t),
        password: createPasswordSchema(t),
    });

type LoginFormValues = z.infer<ReturnType<typeof createLoginSchema>>;

interface LoginFormProps {
    onForgotPassword: () => void;
}

export function LoginForm({ onForgotPassword }: LoginFormProps) {
    const { t } = useTranslation("auth");
    const navigate = useNavigate();
    const redirectTo = useRedirectAfterLogin();
    const [error, setError] = useState<string | null>(null);
    const schema = useMemo(() => createLoginSchema(t), [t]);

    const {
        register,
        handleSubmit,
        formState: { errors, isSubmitting },
    } = useForm<LoginFormValues>({
        resolver: zodResolver(schema),
        defaultValues: { email: "", password: "" },
    });

    const onSubmit = async (data: LoginFormValues) => {
        setError(null);
        try {
            const { error, data: sessionData } = await signIn.email({
                email: data.email,
                password: data.password,
            });
            if (error) {
                setError(authErrorMessage(t, error, t("errors.signInFailed")));
                return;
            }
            toast.success(t("login.success", { name: sessionData?.user?.name || "" }));
            queryClient.clear();
            navigate(redirectTo, { replace: true });
        } catch (err) {
            logger.error("Erro ao entrar", err);
            setError(t("errors.network"));
        }
    };

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <AuthErrorBanner message={error} />
            <div className="space-y-2">
                <Label htmlFor="email">{t("email")}</Label>
                <Input
                    id="email"
                    type="email"
                    placeholder={t("emailPlaceholder")}
                    disabled={isSubmitting}
                    {...register("email")}
                />
                {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
            </div>
            <div className="space-y-2">
                <div className="flex items-center justify-between">
                    <Label htmlFor="password">{t("password")}</Label>
                    <button
                        type="button"
                        onClick={onForgotPassword}
                        className="text-xs text-muted-foreground hover:text-foreground transition-colors"
                    >
                        {t("login.forgotPassword")}
                    </button>
                </div>
                <Input
                    id="password"
                    type="password"
                    disabled={isSubmitting}
                    {...register("password")}
                />
                {errors.password && <p className="text-xs text-destructive">{errors.password.message}</p>}
            </div>
            <Button type="submit" className="w-full" disabled={isSubmitting}>
                {isSubmitting && <Loader2 className="mr-2 size-4 animate-spin" />}
                {t("login.submit")}
            </Button>
        </form>
    );
}
