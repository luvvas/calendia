import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { AppSheetFooter } from "@/components/layout/app-sheet";
import { useMarkSheetChanged } from "@/components/layout/app-sheet-context";
import { logger } from "@/lib/logger";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { DatePicker } from "@/components/date-picker";
import { PdfFileField } from "@/components/pdf-file-field";
import { Label } from "@/components/ui/label";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { zodResolver } from "@hookform/resolvers/zod";
import { format, startOfDay } from "date-fns";
import type { TFunction } from "i18next";
import { FileText, Loader2, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import * as z from "zod/v3";
import { editableTitle, suggestedTitle } from "../record-title";

const MAX_TEXT = 100_000;

const createRecordSchema = (t: TFunction<"pacientes">) =>
    z.object({
        title: z.string().trim().refine((title) => !title || title.length >= 3, t("recordForm.titleMin")),
        category: z.string().min(1, t("recordForm.categoryRequired")),
        dateOfService: z
            .date({ required_error: t("recordForm.dateRequired") })
            .refine((date) => date <= new Date(), t("recordForm.dateFuture")),
        textContent: z.string().max(MAX_TEXT, t("recordForm.textMax")),
    });

type FormValues = z.infer<ReturnType<typeof createRecordSchema>>;

export type ClinicalRecordFormValues = FormValues & { file?: File; removeFile: boolean };

export interface ClinicalRecordInitialData extends FormValues {
    hasFile: boolean;
    fileName: string | null;
}

function momentOfService(day: Date) {
    return new Date(`${format(day, "yyyy-MM-dd")}T12:00:00-03:00`);
}

interface ClinicalRecordFormProps {
    onSave: (data: ClinicalRecordFormValues) => Promise<void>;
    onCancel: () => void;
    initialData?: ClinicalRecordInitialData;
}

export function ClinicalRecordForm({ onSave, onCancel, initialData }: ClinicalRecordFormProps) {
    const { t } = useTranslation("pacientes");
    const markChanged = useMarkSheetChanged();
    const schema = useMemo(() => createRecordSchema(t), [t]);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [pdfFile, setPdfFile] = useState<File | null>(null);
    const [fileError, setFileError] = useState<string | null>(null);
    const [keepsFile, setKeepsFile] = useState(initialData?.hasFile ?? false);

    const {
        register,
        handleSubmit,
        control,
        setError,
        clearErrors,
        formState: { errors },
    } = useForm<FormValues>({
        resolver: zodResolver(schema),
        defaultValues: {
            title: initialData ? editableTitle(initialData) : "",
            category: initialData?.category ?? "evolucao",
            dateOfService: startOfDay(initialData?.dateOfService ?? new Date()),
            textContent: initialData?.textContent ?? "",
        },
    });
    const [category, dateOfService] = useWatch({ control, name: ["category", "dateOfService"] });

    const onSubmit = async (data: FormValues) => {
        if (fileError) {
            toast.error(fileError);
            return;
        }
        if (!data.textContent.trim() && !pdfFile && !keepsFile) {
            setError("textContent", { message: t("recordForm.contentRequired") }, { shouldFocus: true });
            return;
        }

        setIsSubmitting(true);
        try {
            await onSave({
                ...data,
                title: data.title || suggestedTitle(data.category, data.dateOfService),
                textContent: data.textContent.trim(),
                dateOfService: momentOfService(data.dateOfService),
                file: pdfFile ?? undefined,
                removeFile: !!initialData?.hasFile && !keepsFile,
            });
        } catch (error) {
            logger.error("Erro ao salvar registro clínico", error);
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-6 h-full pt-2">
            <div className="flex-1 space-y-4 px-1">
                <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                        <Label htmlFor="category">{t("recordForm.category")}</Label>
                        <Controller
                            name="category"
                            control={control}
                            render={({ field }) => (
                                <Select onValueChange={field.onChange} value={field.value}>
                                    <SelectTrigger id="category" className="w-full">
                                        <SelectValue placeholder={t("recordForm.categoryPlaceholder")} />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="evolucao">{t("recordForm.progressNote")}</SelectItem>
                                        <SelectItem value="contrato">{t("recordForm.contract")}</SelectItem>
                                        <SelectItem value="atestado">{t("recordForm.certificate")}</SelectItem>
                                        <SelectItem value="laudo">{t("recordForm.report")}</SelectItem>
                                        <SelectItem value="documento_externo">{t("recordForm.externalDocument")}</SelectItem>
                                        <SelectItem value="teste_psicologico">{t("recordForm.testMaterial")}</SelectItem>
                                        <SelectItem value="outro">{t("recordForm.other")}</SelectItem>
                                    </SelectContent>
                                </Select>
                            )}
                        />
                        {errors.category && <p className="text-xs text-destructive">{errors.category.message}</p>}
                    </div>

                    <div className="space-y-1.5">
                        <Label htmlFor="dateOfService">{t("recordForm.date")}</Label>
                        <Controller
                            name="dateOfService"
                            control={control}
                            render={({ field }) => (
                                <DatePicker id="dateOfService" date={field.value} setDate={field.onChange} />
                            )}
                        />
                        {errors.dateOfService && <p className="text-xs text-destructive">{errors.dateOfService.message}</p>}
                    </div>
                </div>

                <div className="space-y-1.5">
                    <Label htmlFor="textContent">{t("recordForm.text")}</Label>
                    <Textarea
                        id="textContent"
                        className="min-h-56"
                        placeholder={t("recordForm.textPlaceholder")}
                        aria-invalid={!!errors.textContent}
                        {...register("textContent")}
                    />
                    {errors.textContent && <p className="text-xs text-destructive">{errors.textContent.message}</p>}
                </div>

                <div className="space-y-1.5">
                    <Label htmlFor="title">{t("recordForm.title")}</Label>
                    <Input id="title" placeholder={suggestedTitle(category, dateOfService)} {...register("title")} />
                    {errors.title && <p className="text-xs text-destructive">{errors.title.message}</p>}
                </div>

                {keepsFile && !pdfFile && (
                    <div className="flex items-center gap-2 rounded-lg border px-3 py-2">
                        <FileText className="size-4 shrink-0 text-muted-foreground" />
                        <span className="min-w-0 flex-1 truncate">{initialData?.fileName ?? t("recordForm.currentPdf")}</span>
                        <Button type="button" variant="ghost" size="sm" className="gap-1.5" onClick={() => {
                                setKeepsFile(false);
                                markChanged();
                            }}>
                            <Trash2 className="size-4" />
                            {t("recordForm.removePdf")}
                        </Button>
                    </div>
                )}
                <PdfFileField
                    label={keepsFile ? t("recordForm.replacePdf") : t("recordForm.pdf")}
                    file={pdfFile}
                    error={fileError}
                    onChange={(file, error) => {
                        setPdfFile(file);
                        setFileError(error);
                        if (file) clearErrors("textContent");
                    }}
                />
            </div>

            <AppSheetFooter className="items-center">
                <p className="mr-auto hidden text-xs text-muted-foreground sm:block">{t("recordForm.draftHint")}</p>
                <Button type="button" variant="outline" onClick={onCancel} disabled={isSubmitting}>
                    {t("actions.cancel")}
                </Button>
                <Button type="submit" disabled={isSubmitting}>
                    {isSubmitting && <Loader2 className="mr-2 size-4 animate-spin" />}
                    {t("recordForm.submit")}
                </Button>
            </AppSheetFooter>
        </form>
    );
}
