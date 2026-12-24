import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import type { FormAnswers, FormQuestion } from "../types";

type Answer = FormAnswers[string];

interface PublicQuestionProps {
    question: FormQuestion;
    value: Answer | undefined;
    isMissing: boolean;
    onChange: (value: Answer | undefined) => void;
}

const SCALE = Array.from({ length: 11 }, (_, value) => ({ value, label: String(value) }));
const YES_NO = [
    { value: true, label: "Sim" },
    { value: false, label: "Não" },
];

function choicesOf(question: FormQuestion): { value: Answer; label: string }[] {
    if (question.type === "escala") return SCALE;
    if (question.type === "sim_nao") return YES_NO;
    if (question.type === "escolha") return question.options.map((option) => ({ value: option, label: option }));
    return [];
}

const LAYOUT = {
    texto: "",
    escala: "grid grid-cols-6 gap-2 sm:grid-cols-11",
    sim_nao: "grid grid-cols-2 gap-2",
    escolha: "flex flex-col gap-2",
};

export function PublicQuestion({ question, value, isMissing, onChange }: PublicQuestionProps) {
    const { id, type, label, required } = question;
    const errorId = `${id}-erro`;
    const legendId = `${id}-pergunta`;

    return (
        <fieldset
            id={id}
            tabIndex={-1}
            aria-describedby={isMissing ? errorId : undefined}
            className={cn("min-w-0 rounded-xl border bg-card p-4 outline-none", isMissing && "border-destructive")}
        >
            <legend className="sr-only">{label}</legend>
            <p id={legendId} aria-hidden="true" className="mb-3 whitespace-pre-line text-base font-medium wrap-break-word">
                {label}
                {!required && <span className="ml-1.5 text-sm font-normal text-muted-foreground">(opcional)</span>}
            </p>

            {type === "texto" ? (
                <Textarea
                    aria-label={label}
                    aria-invalid={isMissing}
                    className="min-h-28"
                    maxLength={2000}
                    value={typeof value === "string" ? value : ""}
                    onChange={(event) => onChange(event.target.value)}
                />
            ) : (
                <div className={LAYOUT[type]}>
                    {choicesOf(question).map((choice) => (
                        <label
                            key={choice.label}
                            className={cn(
                                "flex min-h-11 cursor-pointer items-center rounded-lg border px-3 py-2 text-base transition-colors wrap-anywhere",
                                "has-checked:border-primary has-checked:bg-primary has-checked:text-primary-foreground",
                                "has-focus-visible:ring-3 has-focus-visible:ring-ring/50",
                                type !== "escolha" && "justify-center px-1 tabular-nums"
                            )}
                        >
                            <input
                                type="radio"
                                className="sr-only"
                                name={id}
                                checked={value === choice.value}
                                onChange={() => onChange(choice.value)}
                            />
                            {choice.label}
                        </label>
                    ))}
                </div>
            )}

            <div className="flex items-start justify-between gap-3">
                {isMissing && (
                    <p id={errorId} className="mt-2 text-sm text-destructive">
                        Responda esta pergunta para enviar.
                    </p>
                )}
                {!required && type !== "texto" && value !== undefined && (
                    <button type="button" className="mt-2 text-sm text-muted-foreground underline" onClick={() => onChange(undefined)}>
                        Limpar resposta
                    </button>
                )}
            </div>
        </fieldset>
    );
}
