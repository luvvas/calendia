import { Button } from "@/components/ui/button";
import { trpc } from "@/lib/trpc";
import { useSession } from "@/lib/auth-client";
import { useEffect } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { AuthShell } from "./components/auth-shell";

const ERROR_COPY: Record<string, string> = {
    TOKEN_EXPIRED: "O link expirou. Peça a troca de novo em Perfil, na aba Perfil.",
    INVALID_TOKEN: "Este link é inválido. Peça a troca de novo em Perfil, na aba Perfil.",
    USER_NOT_FOUND: "Este link já foi usado ou a conta não existe mais.",
    INVALID_USER: "Este navegador está com outra conta aberta. Saia dela e abra o link de novo.",
};

export function EmailChangedPage() {
    const [searchParams] = useSearchParams();
    const errorCode = searchParams.get("error");
    const { data: session } = useSession();
    const utils = trpc.useUtils();

    useEffect(() => {
        if (!errorCode) void utils.psychologist.me.invalidate();
    }, [errorCode, utils]);

    const destination = session ? "/inicio" : "/login";
    const label = session ? "Ir para o início" : "Ir para o login";

    if (errorCode) {
        return (
            <AuthShell
                title="Não foi possível trocar o e-mail"
                description={ERROR_COPY[errorCode] ?? "Peça a troca de novo em Perfil, na aba Perfil."}
            >
                <Button asChild variant="outline" className="w-full">
                    <Link to={destination}>{label}</Link>
                </Button>
            </AuthShell>
        );
    }

    return (
        <AuthShell
            title="E-mail alterado"
            description={
                session
                    ? `A partir de agora, entre com ${session.user.email}.`
                    : "A partir de agora, entre com o novo e-mail."
            }
        >
            <Button asChild className="w-full">
                <Link to={destination}>{label}</Link>
            </Button>
        </AuthShell>
    );
}
