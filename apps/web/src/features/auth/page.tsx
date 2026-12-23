import { useState } from "react";
import { Trans, useTranslation } from "react-i18next";
import { useSearchParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";

import { Button } from "@/components/ui/button";
import { BETA_FORM_URL } from "@/lib/beta";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AuthShell } from "./components/auth-shell";
import { LoginForm } from "./components/login-form";
import { RegisterForm } from "./components/register-form";
import { ForgotPasswordForm } from "./components/forgot-password-form";

type View = "auth" | "forgot" | "forgot-sent";
type Tab = "login" | "register";

export function AuthPage() {
    const { t } = useTranslation("auth");
    const [searchParams] = useSearchParams();
    const [view, setView] = useState<View>("auth");
    const [tab, setTab] = useState<Tab>(searchParams.get("tab") === "register" ? "register" : "login");
    const backToLogin = () => setView("auth");

    if (view === "forgot") {
        return (
            <AuthShell
                title={t("forgot.title")}
                description={t("forgot.description")}
            >
                <ForgotPasswordForm onSent={() => setView("forgot-sent")} />
                <button
                    type="button"
                    onClick={backToLogin}
                    className="mt-6 flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
                >
                    <ArrowLeft className="size-4" />
                    {t("forgot.backToLogin")}
                </button>
            </AuthShell>
        );
    }

    if (view === "forgot-sent") {
        return (
            <AuthShell
                title={t("forgot.sentTitle")}
                description={t("forgot.sentDescription")}
            >
                <Button variant="outline" className="w-full" onClick={backToLogin}>
                    {t("forgot.backToLogin")}
                </Button>
            </AuthShell>
        );
    }

    return (
        <AuthShell title={t(`${tab}.title`)} description={t(`${tab}.description`)}>
            <Tabs value={tab} onValueChange={(value) => setTab(value as Tab)} className="w-full gap-6">
                <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="login">{t("login.tab")}</TabsTrigger>
                    <TabsTrigger value="register">{t("register.tab")}</TabsTrigger>
                </TabsList>
                <TabsContent value="login" className="mt-0">
                    <LoginForm onForgotPassword={() => setView("forgot")} />
                </TabsContent>
                <TabsContent value="register" className="mt-0">
                    <p className="mb-6 text-center text-sm text-muted-foreground">
                        <Trans
                            t={t}
                            i18nKey="register.invite"
                            components={{
                                formLink: (
                                    <a
                                        href={BETA_FORM_URL}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="font-medium text-primary underline-offset-4 hover:underline"
                                    />
                                ),
                            }}
                        />
                    </p>
                    <RegisterForm />
                </TabsContent>
            </Tabs>
        </AuthShell>
    );
}
