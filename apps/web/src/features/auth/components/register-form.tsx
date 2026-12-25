import { useMemo, useState } from "react";
import { Trans, useTranslation } from "react-i18next";
import type { TFunction } from "i18next";
import { Link, useNavigate } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod/v3";
import { toast } from "sonner";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { signUp } from "@/lib/auth-client";
import { logger } from "@/lib/logger";
import { queryClient } from "@/lib/query-client";
import { formatCRP, formatPhone } from "@/utils/format";
import { createEmailSchema, createPasswordSchema } from "../constants";
import { authErrorMessage } from "../error-message";
import { AuthErrorBanner } from "./auth-shell";

const CONSENT_VERSION = "2026-12-24";

const createRegisterSchema = (t: TFunction<"auth">) =>
    z.object({
        name: z.string().min(3, t("validation.nameMin")),
        crp: z.string().min(8, t("validation.crpInvalid")),
        phone: z.string().min(14, t("validation.phoneInvalid")),
        city: z.string().min(2, t("validation.cityRequired")),
        email: createEmailSchema(t),
        password: createPasswordSchema(t),
    });

type RegisterFormValues = z.infer<ReturnType<typeof createRegisterSchema>>;

export function RegisterForm() {
    const { t } = useTranslation("auth");
    const navigate = useNavigate();
    const [error, setError] = useState<string | null>(null);
    const schema = useMemo(() => createRegisterSchema(t), [t]);

    const {
        register,
        control,
        handleSubmit,
        formState: { errors, isSubmitting },
    } = useForm<RegisterFormValues>({
        resolver: zodResolver(schema),
        defaultValues: { name: "", crp: "", phone: "", city: "", email: "", password: "" },
    });

    const onSubmit = async (data: RegisterFormValues) => {
        setError(null);
        try {
            const { error } = await signUp.email({
                ...data,
                consentedAt: new Date().toISOString(),
                consentVersion: CONSENT_VERSION,
            });
            if (error) {
                setError(authErrorMessage(t, error, t("register.failed")));
                return;
            }
            toast.success(t("register.success"));
            queryClient.clear();
            navigate("/inicio", { replace: true });
        } catch (err) {
            logger.error("Erro ao criar conta", err);
            setError(t("errors.network"));
        }
    };

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <AuthErrorBanner message={error} />
            <div className="space-y-2">
                <Label htmlFor="reg-name">{t("register.name")}</Label>
                <Input
                    id="reg-name"
                    placeholder={t("register.namePlaceholder")}
                    disabled={isSubmitting}
                    {...register("name")}
                />
                {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
            </div>
            <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                    <Label htmlFor="reg-crp">{t("register.crp")}</Label>
                    <Controller
                        name="crp"
                        control={control}
                        render={({ field }) => (
                            <Input
                                id="reg-crp"
                                placeholder="00/000000"
                                inputMode="numeric"
                                disabled={isSubmitting}
                                name={field.name}
                                ref={field.ref}
                                value={field.value}
                                onBlur={field.onBlur}
                                onChange={(e) => field.onChange(formatCRP(e.target.value))}
                            />
                        )}
                    />
                    {errors.crp && <p className="text-xs text-destructive">{errors.crp.message}</p>}
                </div>
                <div className="space-y-2">
                    <Label htmlFor="reg-phone">{t("register.phone")}</Label>
                    <Controller
                        name="phone"
                        control={control}
                        render={({ field }) => (
                            <Input
                                id="reg-phone"
                                type="tel"
                                placeholder="(00) 00000-0000"
                                disabled={isSubmitting}
                                name={field.name}
                                ref={field.ref}
                                value={field.value}
                                onBlur={field.onBlur}
                                onChange={(e) => field.onChange(formatPhone(e.target.value))}
                            />
                        )}
                    />
                    {errors.phone && <p className="text-xs text-destructive">{errors.phone.message}</p>}
                </div>
            </div>
            <div className="space-y-2">
                <Label htmlFor="reg-city">{t("register.city")}</Label>
                <Input
                    id="reg-city"
                    placeholder={t("register.cityPlaceholder")}
                    disabled={isSubmitting}
                    {...register("city")}
                />
                {errors.city && <p className="text-xs text-destructive">{errors.city.message}</p>}
            </div>
            <div className="space-y-2">
                <Label htmlFor="reg-email">{t("email")}</Label>
                <Input
                    id="reg-email"
                    type="email"
                    placeholder={t("emailPlaceholder")}
                    disabled={isSubmitting}
                    {...register("email")}
                />
                {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
            </div>
            <div className="space-y-2">
                <Label htmlFor="reg-password">{t("password")}</Label>
                <Input
                    id="reg-password"
                    type="password"
                    placeholder="********"
                    disabled={isSubmitting}
                    {...register("password")}
                />
                {errors.password && <p className="text-xs text-destructive">{errors.password.message}</p>}
            </div>
            <p className="text-xs text-muted-foreground text-center leading-relaxed">
                <Trans
                    t={t}
                    i18nKey="register.consent"
                    components={{
                        termsLink: (
                            <Link
                                to="/termos-de-uso"
                                target="_blank"
                                className="underline underline-offset-2 hover:text-foreground transition-colors"
                            />
                        ),
                        privacyLink: (
                            <Link
                                to="/politica-de-privacidade"
                                target="_blank"
                                className="underline underline-offset-2 hover:text-foreground transition-colors"
                            />
                        ),
                    }}
                />
            </p>
            <Button type="submit" className="w-full" disabled={isSubmitting}>
                {isSubmitting && <Loader2 className="mr-2 size-4 animate-spin" />}
                {t("register.submit")}
            </Button>
        </form>
    );
}
