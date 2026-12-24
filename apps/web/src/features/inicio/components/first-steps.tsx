import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { ArrowRight, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useFeatureFlag } from "@/lib/feature-flags";
import { trpc, type RouterOutputs } from "@/lib/trpc";
import { openProfile } from "@/lib/profile-sheet";
import { firstSteps, type FirstStep, readDismissed, writeDismissed } from "../first-steps";

type Profile = NonNullable<RouterOutputs["psychologist"]["me"]>;

interface FirstStepsProps {
    patientCount: number;
    hasAppointments: boolean;
}

export function FirstSteps(props: FirstStepsProps) {
    const { data: me } = trpc.psychologist.me.useQuery();
    return me ? <FirstStepsPanel key={me.id} me={me} {...props} /> : null;
}

function FirstStepsPanel({ me, patientCount, hasAppointments }: FirstStepsProps & { me: Profile }) {
    const { t } = useTranslation("inicio");
    const paymentsEnabled = useFeatureFlag("pagamentos");
    const [isDismissed, setDismissed] = useState(() => readDismissed(me.id));
    const steps = firstSteps({
        hasWorkSchedule: !!me.workSchedule,
        patientCount,
        hasAppointments,
        hasCpf: !!me.cpf,
        hasPixKey: !!me.pixKey,
        paymentsEnabled,
    });
    const doneCount = steps.filter((step) => step.done).length;
    if (isDismissed || doneCount === steps.length) return null;

    const dismiss = () => {
        writeDismissed(me.id);
        setDismissed(true);
    };

    return (
        <section aria-labelledby="first-steps-title" className="rounded-lg border bg-card">
            <div className="flex items-center justify-between gap-2 border-b px-4 py-3">
                <div className="min-w-0">
                    <h2 id="first-steps-title" className="text-sm font-semibold">
                        {t("firstSteps.title")}
                    </h2>
                    <p className="text-xs text-muted-foreground">
                        {t("firstSteps.progress", { done: doneCount, total: steps.length })}
                    </p>
                </div>
                <Button variant="ghost" size="sm" className="shrink-0" onClick={dismiss}>
                    {t("firstSteps.dismiss")}
                </Button>
            </div>
            <ol className="divide-y">
                {steps.map((step, index) => (
                    <li key={step.key}>
                        {step.done ? (
                            <div className="flex items-center gap-3 px-4 py-3 text-muted-foreground">
                                <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-accent text-accent-foreground">
                                    <Check className="size-4" />
                                    <span className="sr-only">{t("firstSteps.done")}</span>
                                </span>
                                <p className="text-sm line-through">{t(`firstSteps.${step.key}.title`)}</p>
                            </div>
                        ) : (
                            <StepAction step={step}>
                                <span className="flex size-7 shrink-0 items-center justify-center rounded-full border text-xs font-semibold">
                                    {index + 1}
                                </span>
                                <span className="min-w-0 flex-1">
                                    <span className="block text-sm font-medium">{t(`firstSteps.${step.key}.title`)}</span>
                                    <span className="block text-xs text-muted-foreground">{t(`firstSteps.${step.key}.why`)}</span>
                                </span>
                                <ArrowRight className="size-4 shrink-0 text-muted-foreground" />
                            </StepAction>
                        )}
                    </li>
                ))}
            </ol>
        </section>
    );
}

function StepAction({ step, children }: { step: FirstStep; children: React.ReactNode }) {
    const className = "flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-muted/50";
    if ("to" in step) {
        return (
            <Link to={step.to} className={className}>
                {children}
            </Link>
        );
    }
    return (
        <button type="button" className={className} onClick={() => openProfile(step.profileTab)}>
            {children}
        </button>
    );
}
