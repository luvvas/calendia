import { useTranslation } from "react-i18next";
import { AppSheetFooter } from "@/components/layout/app-sheet";
import { logger } from "@/lib/logger";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
import { Loader2 } from "lucide-react";
import { useMemo, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import * as z from "zod/v3";

const createDocumentSchema = (t: TFunction<"pacientes">) =>
    z.object({
        title: z.string().min(3, t("recordForm.titleMin")),
        category: z.string().min(1, t("recordForm.categoryRequired")),
        patientId: z.string().min(1, t("recordForm.patientRequired")),
        dateOfService: z
            .date({ required_error: t("recordForm.dateRequired") })
            .refine((date) => date <= new Date(), t("recordForm.dateFuture")),
    });

type FormValues = z.infer<ReturnType<typeof createDocumentSchema>>;

export type ClinicalRecordFormValues = FormValues & { file?: File };

function momentOfService(day: Date) {
    return new Date(`${format(day, "yyyy-MM-dd")}T12:00:00-03:00`);
}

interface ClinicalRecordFormProps {
    onSave: (data: ClinicalRecordFormValues) => Promise<void>;
    onCancel: () => void;
    patients: { id: string; nome: string }[];
    initialData?: {
        title: string;
        category: string;
        patientId?: string | null;
    };
}

export function ClinicalRecordForm({ onSave, onCancel, patients, initialData }: ClinicalRecordFormProps) {
    const { t } = useTranslation("pacientes");
    const schema = useMemo(() => createDocumentSchema(t), [t]);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [pdfFile, setPdfFile] = useState<File | null>(null);
    const [fileError, setFileError] = useState<string | null>(null);

    const {
        register,
        handleSubmit,
        control,
        formState: { errors },
    } = useForm<FormValues>({
        resolver: zodResolver(schema),
        defaultValues: {
            title: initialData?.title || "",
            category: initialData?.category || "evolucao",
            patientId: initialData?.patientId || "",
            dateOfService: startOfDay(new Date()),
        },
    });

    const onSubmit = async (data: FormValues) => {
        if (!initialData && !pdfFile) {
            setFileError(t("recordForm.pdfRequired"));
            return;
        }

        setIsSubmitting(true);
        try {
            await onSave({
                ...data,
                dateOfService: momentOfService(data.dateOfService),
                file: pdfFile || undefined,
            });
        } catch (error) {
            logger.error("Erro ao salvar registro clínico", error);
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-6 h-full pt-2">
            <div className="flex-1 space-y-4 overflow-y-auto px-1">
                <div className="space-y-1.5">
                    <Label htmlFor="title">{t("recordForm.title")}</Label>
                    <Input
                        id="title"
                        placeholder={t("recordForm.titlePlaceholder")}
                        {...register("title")}
                    />
                    {errors.title && <p className="text-xs text-destructive">{errors.title.message}</p>}
                </div>

                <div className="space-y-1.5">
                    <Label htmlFor="category">{t("recordForm.category")}</Label>
                    <Controller
                        name="category"
                        control={control}
                        render={({ field }) => (
                            <Select onValueChange={field.onChange} value={field.value}>
                                <SelectTrigger>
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

                <div className="space-y-1.5">
                    <Label htmlFor="patientId">{t("recordForm.patient")}</Label>
                    <Controller
                        name="patientId"
                        control={control}
                        render={({ field }) => (
                            <Select onValueChange={field.onChange} value={field.value || ""}>
                                <SelectTrigger>
                                    <SelectValue placeholder={t("recordForm.patientPlaceholder")} />
                                </SelectTrigger>
                                <SelectContent>
                                    {patients.map((p) => (
                                        <SelectItem key={p.id} value={p.id}>
                                            {p.nome}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        )}
                    />
                    {errors.patientId && <p className="text-xs text-destructive">{errors.patientId.message}</p>}
                </div>

                <PdfFileField
                    file={pdfFile}
                    error={fileError}
                    onChange={(file, error) => {
                        setPdfFile(file);
                        setFileError(error);
                    }}
                />
            </div>

            <AppSheetFooter>
                <Button type="button" variant="outline" onClick={onCancel} disabled={isSubmitting}>
                    {t("actions.cancel")}
                </Button>
                <Button type="submit" disabled={isSubmitting}>
                    {isSubmitting && <Loader2 className="mr-2 size-4 animate-spin" />}
                    {t("actions.save")}
                </Button>
            </AppSheetFooter>
        </form>
    );
}
