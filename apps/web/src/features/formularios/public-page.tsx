import { useState, type FormEvent } from "react";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import { useParams } from "react-router-dom";
import { BrandScreen } from "@/components/brand/brand-screen";
import { PageLoader } from "@/components/page-loader";
import { Button } from "@/components/ui/button";
import { trpc } from "@/lib/trpc";
import { collectAnswers } from "./answers";
import { PublicQuestion } from "./components/public-question";
import type { FormAnswers } from "./types";

const PATIENT_CODES = ["NOT_FOUND", "PRECONDITION_FAILED", "BAD_REQUEST", "TOO_MANY_REQUESTS"];

function patientMessage(error: { message: string; data?: { code: string } | null }): string | null {
    return error.data && PATIENT_CODES.includes(error.data.code) ? error.message : null;
}

export function PublicFormPage() {
    const { token = "" } = useParams<{ token: string }>();
    const [values, setValues] = useState<FormAnswers>({});
    const [missing, setMissing] = useState<string[]>([]);

    const { data, isPending, isFetching, error, refetch } = trpc.publicForm.open.useQuery(
        { token },
        { staleTime: Infinity, refetchOnWindowFocus: false, refetchOnReconnect: false }
    );
    const answerMutation = trpc.publicForm.answer.useMutation();

    if (answerMutation.isSuccess) {
        return (
            <BrandScreen scenery>
                <CheckCircle2 className="size-12 text-emerald-600" />
                <h1 className="text-2xl font-semibold">Respostas enviadas</h1>
                <p className="max-w-sm text-muted-foreground">
                    {data ? `${data.psychologistName} já pode ver o que você respondeu.` : "Obrigado por responder."} Você pode fechar esta
                    página.
                </p>
            </BrandScreen>
        );
    }

    if (isPending) return <PageLoader />;

    if (!data) {
        const message = error && patientMessage(error);
        return (
            <BrandScreen scenery>
                <AlertCircle className="size-12 text-destructive" />
                <h1 className="text-xl font-semibold">{message ? "Formulário indisponível" : "Não foi possível abrir o formulário"}</h1>
                <p className="max-w-sm text-muted-foreground">{message ?? "Verifique sua conexão e tente de novo."}</p>
                {!message && (
                    <Button variant="outline" disabled={isFetching} onClick={() => refetch()}>
                        Tentar de novo
                    </Button>
                )}
            </BrandScreen>
        );
    }

    const setAnswer = (id: string, value: FormAnswers[string] | undefined) => {
        setMissing((ids) => ids.filter((other) => other !== id));
        setValues((previous) => {
            const next = { ...previous };
            if (value === undefined) delete next[id];
            else next[id] = value;
            return next;
        });
    };

    const handleSubmit = (event: FormEvent) => {
        event.preventDefault();
        const collected = collectAnswers(data.questions, values);
        setMissing(collected.missing);
        if (collected.missing.length > 0) {
            document.getElementById(collected.missing[0])?.focus();
            return;
        }
        answerMutation.mutate({ token, answers: collected.answers });
    };

    return (
        <BrandScreen>
            <form onSubmit={handleSubmit} noValidate className="flex w-full max-w-xl flex-1 flex-col gap-4 text-left">
                <div className="space-y-1">
                    <h1 className="text-2xl font-semibold wrap-break-word">{data.title}</h1>
                    <p className="text-muted-foreground">
                        Enviado por <span className="font-medium text-foreground">{data.psychologistName}</span>, que recebe suas respostas.
                    </p>
                </div>

                {data.questions.map((question) => (
                    <PublicQuestion
                        key={question.id}
                        question={question}
                        value={values[question.id]}
                        isMissing={missing.includes(question.id)}
                        onChange={(value) => setAnswer(question.id, value)}
                    />
                ))}

                {answerMutation.error && (
                    <p role="alert" className="text-sm text-destructive">
                        {patientMessage(answerMutation.error) ?? "Não foi possível enviar. Verifique sua conexão e tente de novo."}
                    </p>
                )}
                <div className="space-y-2">
                    <Button type="submit" size="lg" className="h-12 w-full text-base" disabled={answerMutation.isPending}>
                        {answerMutation.isPending && <Loader2 className="mr-2 size-4 animate-spin" />}
                        Enviar respostas
                    </Button>
                    <p className="text-center text-sm text-muted-foreground">Depois de enviar, não dá para mudar as respostas.</p>
                </div>
            </form>
        </BrandScreen>
    );
}
