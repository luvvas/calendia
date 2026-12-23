import { useState } from "react";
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

const TAB_COPY: Record<Tab, { title: string; description: string }> = {
    login: { title: "Boas-vindas de volta", description: "Entre com seu email e senha para acessar seu consultório." },
    register: { title: "Crie sua conta", description: "Leva menos de um minuto. Durante o beta, use o email informado na inscrição." },
};

export function AuthPage() {
    const [searchParams] = useSearchParams();
    const [view, setView] = useState<View>("auth");
    const [tab, setTab] = useState<Tab>(searchParams.get("tab") === "register" ? "register" : "login");
    const backToLogin = () => setView("auth");

    if (view === "forgot") {
        return (
            <AuthShell
                title="Recuperar senha"
                description="Informe seu email e enviaremos um link para redefinir sua senha."
            >
                <ForgotPasswordForm onSent={() => setView("forgot-sent")} />
                <button
                    type="button"
                    onClick={backToLogin}
                    className="mt-6 flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
                >
                    <ArrowLeft className="size-4" />
                    Voltar para o login
                </button>
            </AuthShell>
        );
    }

    if (view === "forgot-sent") {
        return (
            <AuthShell
                title="Email enviado"
                description="Se esse email estiver cadastrado, você receberá um link para redefinir sua senha em instantes. Não chegou? Confira a pasta de spam ou lixo eletrônico."
            >
                <Button variant="outline" className="w-full" onClick={backToLogin}>
                    Voltar para o login
                </Button>
            </AuthShell>
        );
    }

    return (
        <AuthShell title={TAB_COPY[tab].title} description={TAB_COPY[tab].description}>
            <Tabs value={tab} onValueChange={(value) => setTab(value as Tab)} className="w-full gap-6">
                <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="login">Entrar</TabsTrigger>
                    <TabsTrigger value="register">Cadastrar</TabsTrigger>
                </TabsList>
                <TabsContent value="login" className="mt-0">
                    <LoginForm onForgotPassword={() => setView("forgot")} />
                </TabsContent>
                <TabsContent value="register" className="mt-0">
                    <p className="mb-6 text-center text-sm text-muted-foreground">
                        Ainda não tem convite?{" "}
                        <a
                            href={BETA_FORM_URL}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-medium text-primary underline-offset-4 hover:underline"
                        >
                            Peça o seu
                        </a>
                    </p>
                    <RegisterForm />
                </TabsContent>
            </Tabs>
        </AuthShell>
    );
}
