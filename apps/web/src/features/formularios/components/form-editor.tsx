import { useMemo } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowDown, ArrowUp, Loader2, Plus, Trash2 } from "lucide-react";
import { Controller, useFieldArray, useForm, useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { AppSheetFooter } from "@/components/layout/app-sheet";
import { useMarkSheetChanged } from "@/components/layout/app-sheet-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { MAX_QUESTIONS, QUESTION_TYPES, createFormSchema, newQuestion, toFormInput, toFormValues, type FormValues } from "../form-schema";
import type { FormInput, FormQuestion } from "../types";

interface FormEditorProps {
    initialData?: { title: string; questions: FormQuestion[] };
    isSaving: boolean;
    onSave: (data: FormInput) => void;
    onCancel: () => void;
}

export function FormEditor({ initialData, isSaving, onSave, onCancel }: FormEditorProps) {
    const { t } = useTranslation("formularios");
    const schema = useMemo(() => createFormSchema(t), [t]);
    const {
        register,
        control,
        handleSubmit,
        formState: { errors },
    } = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: toFormValues(initialData) });
    const { fields, append, remove, move } = useFieldArray({ control, name: "questions", keyName: "key" });
    const questions = useWatch({ control, name: "questions" });
    const markSheetChanged = useMarkSheetChanged();

    const moveQuestion = (from: number, to: number) => {
        markSheetChanged();
        move(from, to);
    };

    return (
        <form onSubmit={handleSubmit((values) => onSave(toFormInput(values)))} className="flex flex-col gap-5">
            <div className="space-y-1.5">
                <Label htmlFor="form-title">{t("editor.title")}</Label>
                <Input id="form-title" maxLength={200} placeholder={t("editor.titlePlaceholder")} {...register("title")} />
                {errors.title ? (
                    <p className="text-xs text-destructive">{errors.title.message}</p>
                ) : (
                    <p className="text-xs text-muted-foreground">{t("editor.titleHint")}</p>
                )}
            </div>

            <div className="flex flex-1 flex-col gap-3 pb-5">
                <h3 className="text-sm font-medium">{t("editor.questions")}</h3>
                {fields.map((field, index) => {
                    const number = index + 1;
                    const error = errors.questions?.[index];
                    const prefix = `question-${field.id}`;
                    return (
                        <fieldset key={field.key} className="min-w-0 space-y-3 rounded-lg border bg-card p-3" aria-label={t("editor.question", { number })}>
                            <div className="flex items-center justify-between">
                                <span className="text-xs font-medium text-muted-foreground">{t("editor.question", { number })}</span>
                                <div className="flex items-center">
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon"
                                        className="size-8"
                                        title={t("editor.moveUp", { number })}
                                        disabled={index === 0}
                                        onClick={() => moveQuestion(index, index - 1)}
                                    >
                                        <ArrowUp className="size-3.5" />
                                    </Button>
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon"
                                        className="size-8"
                                        title={t("editor.moveDown", { number })}
                                        disabled={index === fields.length - 1}
                                        onClick={() => moveQuestion(index, index + 1)}
                                    >
                                        <ArrowDown className="size-3.5" />
                                    </Button>
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon"
                                        className="size-8 text-destructive hover:bg-destructive/10 hover:text-destructive"
                                        title={t("editor.remove", { number })}
                                        disabled={fields.length === 1}
                                        onClick={() => {
                                            markSheetChanged();
                                            remove(index);
                                        }}
                                    >
                                        <Trash2 className="size-3.5" />
                                    </Button>
                                </div>
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor={`${prefix}-label`}>{t("editor.label")}</Label>
                                <Textarea id={`${prefix}-label`} maxLength={500} className="min-h-10" {...register(`questions.${index}.label`)} />
                                {error?.label && <p className="text-xs text-destructive">{error.label.message}</p>}
                            </div>

                            <div className="flex flex-wrap items-end justify-between gap-3">
                                <div className="space-y-1.5">
                                    <Label htmlFor={`${prefix}-type`}>{t("editor.type")}</Label>
                                    <Controller
                                        name={`questions.${index}.type`}
                                        control={control}
                                        render={({ field: type }) => (
                                            <Select value={type.value} onValueChange={type.onChange}>
                                                <SelectTrigger id={`${prefix}-type`}>
                                                    <SelectValue />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {QUESTION_TYPES.map((value) => (
                                                        <SelectItem key={value} value={value}>
                                                            {t(`types.${value}`)}
                                                        </SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                        )}
                                    />
                                </div>
                                <div className="flex h-8 items-center gap-2">
                                    <Controller
                                        name={`questions.${index}.required`}
                                        control={control}
                                        render={({ field: required }) => (
                                            <Switch id={`${prefix}-required`} checked={required.value} onCheckedChange={required.onChange} />
                                        )}
                                    />
                                    <Label htmlFor={`${prefix}-required`}>{t("editor.required")}</Label>
                                </div>
                            </div>

                            {questions[index]?.type === "escolha" && (
                                <div className="space-y-1.5">
                                    <Label htmlFor={`${prefix}-options`}>{t("editor.options")}</Label>
                                    <Textarea
                                        id={`${prefix}-options`}
                                        className="min-h-20"
                                        placeholder={t("editor.optionsPlaceholder")}
                                        {...register(`questions.${index}.options`)}
                                    />
                                    {error?.options && <p className="text-xs text-destructive">{error.options.message}</p>}
                                </div>
                            )}
                        </fieldset>
                    );
                })}
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="gap-1.5 self-start"
                    disabled={fields.length >= MAX_QUESTIONS}
                    onClick={() => {
                        markSheetChanged();
                        append(newQuestion());
                    }}
                >
                    <Plus className="size-4" />
                    {t("editor.add")}
                </Button>
                {initialData && <p className="text-xs text-muted-foreground">{t("editor.sentHint")}</p>}
            </div>

            <AppSheetFooter>
                <Button type="button" variant="outline" onClick={onCancel} disabled={isSaving}>
                    {t("actions.cancel")}
                </Button>
                <Button type="submit" disabled={isSaving}>
                    {isSaving && <Loader2 className="mr-2 size-4 animate-spin" />}
                    {t("actions.save")}
                </Button>
            </AppSheetFooter>
        </form>
    );
}
