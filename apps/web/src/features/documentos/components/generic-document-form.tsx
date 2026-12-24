import { useTranslation } from "react-i18next";
import { AppSheetFooter } from "@/components/layout/app-sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PdfFileField } from "@/components/pdf-file-field";
import { Label } from "@/components/ui/label";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { logger } from "@/lib/logger";
import { trpc } from "@/lib/trpc";
import { zodResolver } from "@hookform/resolvers/zod";
import type { TFunction } from "i18next";
import { Loader2 } from "lucide-react";
import { useMemo, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import * as z from "zod/v3";

const createGenericDocumentSchema = (t: TFunction<"documentos">) =>
    z.object({
        title: z.string().min(3, t("form.titleMin")),
        type: z.string().min(1, t("form.categoryRequired")),
        isTemplate: z.boolean(),
        patientId: z.string().nullable(),
    });

const NO_PATIENT = "none";

type FormValues = z.infer<ReturnType<typeof createGenericDocumentSchema>>;

export type GenericDocumentFormValues = FormValues & { file?: File };

interface GenericDocumentFormProps {
    onSave: (data: GenericDocumentFormValues) => Promise<void>;
    onCancel: () => void;
    initialData?: {
        title: string;
        type: string;
        isTemplate: boolean;
        patientId: string | null;
    };
}

export function GenericDocumentForm({ onSave, onCancel, initialData }: GenericDocumentFormProps) {
    const { t } = useTranslation("documentos");
    const schema = useMemo(() => createGenericDocumentSchema(t), [t]);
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
            type: initialData?.type || "outro",
            isTemplate: initialData?.isTemplate ?? false,
            patientId: initialData?.patientId ?? null,
        },
    });
    const isTemplate = useWatch({ control, name: "isTemplate" });
    const { data: patients } = trpc.patient.list.useQuery();
    const patientOptions = useMemo(
        () => [...(patients ?? [])].sort((a, b) => (a.nome ?? "").localeCompare(b.nome ?? "", "pt-BR")),
        [patients]
    );

    const onSubmit = async (data: FormValues) => {
        if (!initialData && !pdfFile) {
            setFileError(t("form.pdfRequired"));
            return;
        }

        setIsSubmitting(true);
        try {
            await onSave({
                ...data,
                patientId: data.isTemplate ? null : data.patientId,
                file: pdfFile || undefined,
            });
        } catch (error) {
            logger.error("Erro ao salvar documento", error);
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-6 h-full pt-2">
            <div className="flex-1 space-y-4 overflow-y-auto px-1">
                <div className="space-y-1.5">
                    <Label htmlFor="title">{t("form.title")}</Label>
                    <Input
                        id="title"
                        placeholder={t("form.titlePlaceholder")}
                        {...register("title")}
                    />
                    {errors.title && <p className="text-xs text-destructive">{errors.title.message}</p>}
                </div>

                <div className="space-y-1.5">
                    <Label htmlFor="type">{t("form.category")}</Label>
                    <Controller
                        name="type"
                        control={control}
                        render={({ field }) => (
                            <Select onValueChange={field.onChange} value={field.value}>
                                <SelectTrigger>
                                    <SelectValue placeholder={t("form.categoryPlaceholder")} />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="contrato">{t("form.contract")}</SelectItem>
                                    <SelectItem value="materiais">{t("form.material")}</SelectItem>
                                    <SelectItem value="formulario">{t("form.form")}</SelectItem>
                                    <SelectItem value="outro">{t("form.other")}</SelectItem>
                                </SelectContent>
                            </Select>
                        )}
                    />
                    {errors.type && <p className="text-xs text-destructive">{errors.type.message}</p>}
                </div>

                <div className="flex items-center justify-between rounded-lg pr-3">
                    <div className="space-y-0.5">
                        <Label htmlFor="isTemplate" className="text-sm font-medium">
                            {t("form.template")}
                        </Label>
                    </div>
                    <Controller
                        name="isTemplate"
                        control={control}
                        render={({ field }) => (
                            <Switch
                                id="isTemplate"
                                checked={field.value}
                                onCheckedChange={field.onChange}
                            />
                        )}
                    />
                </div>

                {!isTemplate && (
                    <div className="space-y-1.5">
                        <Label htmlFor="patientId">{t("form.patient")}</Label>
                        <Controller
                            name="patientId"
                            control={control}
                            render={({ field }) => (
                                <Select
                                    onValueChange={(value) => field.onChange(value === NO_PATIENT ? null : value)}
                                    value={field.value ?? NO_PATIENT}
                                >
                                    <SelectTrigger id="patientId">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value={NO_PATIENT}>{t("form.noPatient")}</SelectItem>
                                        {patientOptions.map((p) => (
                                            <SelectItem key={p.id} value={p.id}>
                                                {p.nome}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            )}
                        />
                        <p className="text-xs text-muted-foreground">{t("form.patientHint")}</p>
                    </div>
                )}

                <PdfFileField
                    label={t("form.pdf")}
                    file={pdfFile}
                    error={fileError}
                    hint={initialData ? t("form.keepFileHint") : undefined}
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
