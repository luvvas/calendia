import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import type { TFunction } from "i18next";
import { AppSheetFooter } from "@/components/layout/app-sheet";
import { useForm, useWatch, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod/v3";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2 } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { logger } from "@/lib/logger";
import { trpc } from "@/lib/trpc";
import { DatePicker } from "@/components/date-picker";
import type { Transaction, TransactionInput } from "../types";

const createTransactionSchema = (t: TFunction<"financeiro">) => z.object({
    type: z.enum(["income", "expense"]),
    description: z.string().min(3, t("form.errors.description")),
    amount: z.string().min(1, t("form.errors.amountRequired")).refine((val) => !isNaN(Number(val)), t("form.errors.amountInvalid")),
    date: z.date({ required_error: t("form.errors.dateRequired") }),
    category: z.string().optional(),
    patientId: z.string().optional().nullable(),
    status: z.enum(["paid", "pending"]),
});

type FormValues = z.infer<ReturnType<typeof createTransactionSchema>>;

interface TransactionFormProps {
    defaultType?: Transaction["type"];
    initialData?: Transaction | null;
    onSave: (data: TransactionInput) => Promise<void>;
    onCancel: () => void;
}

export function TransactionForm({ defaultType, initialData, onSave, onCancel }: TransactionFormProps) {
    const { t } = useTranslation("financeiro");
    const transactionSchema = useMemo(() => createTransactionSchema(t), [t]);
    const { data: patients } = trpc.patient.list.useQuery();

    const {
        register,
        handleSubmit,
        control,
        formState: { errors, isSubmitting },
    } = useForm<FormValues>({
        resolver: zodResolver(transactionSchema),
        defaultValues: {
            type: initialData?.type || defaultType || "income",
            description: initialData?.description || "",
            amount: initialData?.amount ? String(initialData.amount) : "",
            date: initialData?.date ? new Date(initialData.date) : new Date(),
            category: initialData?.category || "",
            patientId: initialData?.patientId || "",
            status: initialData?.status || "paid",
        },
    });

    const currentType = useWatch({ control, name: "type" });

    const onSubmit = async (data: FormValues) => {
        try {
            await onSave({
                ...data,
                amount: Number(data.amount),
                patientId: data.patientId === "none" || data.patientId === "" ? null : data.patientId,
            });
        } catch (error) {
            logger.error("Erro ao salvar transação", error);
        }
    };

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col space-y-4 pt-2">
            <div className="space-y-1.5">
                <Label htmlFor="type">{t("form.type")}</Label>
                <Controller
                    name="type"
                    control={control}
                    render={({ field }) => (
                        <Select onValueChange={field.onChange} value={field.value}>
                            <SelectTrigger>
                                <SelectValue placeholder={t("form.typePlaceholder")} />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="income">{t("form.income")}</SelectItem>
                                <SelectItem value="expense">{t("form.expense")}</SelectItem>
                            </SelectContent>
                        </Select>
                    )}
                />
            </div>

            <div className="space-y-1.5">
                <Label htmlFor="description">{t("form.description")}</Label>
                <Input id="description" placeholder={t("form.descriptionPlaceholder")} {...register("description")} />
                {errors.description && <p className="text-xs text-destructive">{errors.description.message}</p>}
            </div>

            <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                    <Label htmlFor="amount">{t("form.amount")}</Label>
                    <Input id="amount" type="number" step="0.01" placeholder="0.00" {...register("amount")} />
                    {errors.amount && <p className="text-xs text-destructive">{errors.amount.message}</p>}
                </div>
                <div className="space-y-1.5">
                    <Label htmlFor="date">{t("form.date")}</Label>
                    <Controller
                        name="date"
                        control={control}
                        render={({ field }) => (
                            <DatePicker
                                id="date"
                                date={field.value}
                                setDate={field.onChange}
                            />
                        )}
                    />
                    {errors.date && <p className="text-xs text-destructive">{errors.date.message}</p>}
                </div>
            </div>

            {currentType === "income" && (
                <div className="space-y-1.5">
                    <Label htmlFor="patientId">{t("form.patient")}</Label>
                    <Controller
                        name="patientId"
                        control={control}
                        render={({ field }) => (
                            <Select onValueChange={field.onChange} value={field.value || "none"}>
                                <SelectTrigger>
                                    <SelectValue placeholder={t("form.patientPlaceholder")} />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="none">{t("form.noPatient")}</SelectItem>
                                    {(patients || []).map((p) => (
                                        <SelectItem key={p.id} value={p.id}>
                                            {p.nome}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        )}
                    />
                </div>
            )}

            <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                    <Label htmlFor="category">{t("form.category")}</Label>
                    <Input id="category" placeholder={t("form.categoryPlaceholder")} {...register("category")} />
                </div>
                <div className="space-y-1.5">
                    <Label htmlFor="status">{t("form.status")}</Label>
                    <Controller
                        name="status"
                        control={control}
                        render={({ field }) => (
                            <Select onValueChange={field.onChange} value={field.value}>
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="paid">
                                        {currentType === "income" ? t("status.received") : t("status.paid")}
                                    </SelectItem>
                                    <SelectItem value="pending">
                                        {currentType === "income" ? t("status.toReceive") : t("status.toPay")}
                                    </SelectItem>
                                </SelectContent>
                            </Select>
                        )}
                    />
                </div>
            </div>

            <AppSheetFooter>
                <Button type="button" variant="outline" onClick={onCancel} disabled={isSubmitting}>
                    {t("form.cancel")}
                </Button>
                <Button type="submit" disabled={isSubmitting}>
                    {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    {t("form.save")}
                </Button>
            </AppSheetFooter>
        </form>
    );
}
