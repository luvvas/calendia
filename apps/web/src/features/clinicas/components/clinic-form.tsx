import { useTranslation } from "react-i18next";
import type { TFunction } from "i18next";
import { AppSheetFooter } from "@/components/layout/app-sheet";
import { logger } from "@/lib/logger";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod/v3";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, Trash2, UserPlus } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { formatCNPJ, formatPhone, getErrorMessage } from "@/utils/format";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { ClinicRooms } from "./clinic-rooms";

const createClinicSchema = (t: TFunction<"clinicas">) => z.object({
    name: z.string().min(3, t("errors.name")),
    cnpj: z.string().min(14, t("errors.cnpj")),
    phone: z.string().min(10, t("errors.phone")),
    email: z.string().min(1, t("errors.emailRequired")).email(t("errors.emailInvalid")),
    address: z.string().min(5, t("errors.address")),
    city: z.string().min(2, t("errors.city")),
});

export type ClinicFormValues = z.infer<ReturnType<typeof createClinicSchema>>;

interface Psychologist {
    id: string;
    name: string;
    email: string;
    phone: string | null;
}

interface NewClinicFormProps {
    onSave: (data: ClinicFormValues) => Promise<void>;
    onCancel: () => void;
    initialData?: ClinicFormValues & {
        id?: string;
        psychologists?: Psychologist[];
        rooms?: { id: string; name: string }[];
    };
    onLinkPsychologist?: (email: string) => Promise<void>;
    onUnlinkPsychologist?: (id: string) => Promise<void>;
}

export function NewClinicForm({
    onSave,
    onCancel,
    initialData,
    onLinkPsychologist,
    onUnlinkPsychologist,
}: NewClinicFormProps) {
    const { t } = useTranslation("clinicas");
    const clinicSchema = useMemo(() => createClinicSchema(t), [t]);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [newPsyEmail, setNewPsyEmail] = useState("");
    const [isLinking, setIsLinking] = useState(false);

    const {
        register,
        handleSubmit,
        setValue,
        control,
        formState: { errors },
    } = useForm<ClinicFormValues>({
        resolver: zodResolver(clinicSchema),
        defaultValues: initialData || {
            name: "",
            cnpj: "",
            phone: "",
            email: "",
            address: "",
            city: "",
        },
    });

    const [cnpjWatch, phoneWatch] = useWatch({ control, name: ["cnpj", "phone"] });

    const onSubmitForm = async (data: ClinicFormValues) => {
        setIsSubmitting(true);
        try {
            await onSave(data);
        } catch (error) {
            logger.error("Erro ao salvar clínica", error);
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleAddPsychologist = async () => {
        if (!newPsyEmail || !onLinkPsychologist) return;
        setIsLinking(true);
        try {
            await onLinkPsychologist(newPsyEmail);
            setNewPsyEmail("");
            toast.success(t("members.invited"));
        } catch (error) {
            toast.error(t("members.inviteError", { message: getErrorMessage(error, t("members.tryAgain")) }));
        } finally {
            setIsLinking(false);
        }
    };

    return (
        <Tabs defaultValue="dados" className="flex flex-col h-full w-full gap-4">
            <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="dados">{t("form.details")}</TabsTrigger>
                <TabsTrigger value="salas" disabled={!initialData?.id}>
                    {t("form.rooms")}
                </TabsTrigger>
                <TabsTrigger value="psicologos" disabled={!initialData?.id}>
                    {t("form.psychologists")}
                </TabsTrigger>
            </TabsList>

            <TabsContent value="salas" data-autosave className="flex-1 pt-1">
                {initialData?.id && <ClinicRooms clinicId={initialData.id} rooms={initialData.rooms ?? []} />}
            </TabsContent>

            <TabsContent value="dados" className="flex flex-1 flex-col">
                <form onSubmit={handleSubmit(onSubmitForm)} className="flex flex-1 flex-col space-y-4 pt-1">
                    <div className="space-y-4">
                        <div className="space-y-1.5">
                            <Label htmlFor="name">{t("form.name")}</Label>
                            <Input
                                id="name"
                                disabled={isSubmitting}
                                placeholder={t("form.namePlaceholder")}
                                {...register("name")}
                            />
                            {errors.name && (
                                <p className="text-xs text-destructive">{errors.name.message}</p>
                            )}
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1.5">
                                <Label htmlFor="cnpj">{t("form.cnpj")}</Label>
                                <Input
                                    id="cnpj"
                                    disabled={isSubmitting}
                                    placeholder="12.345.678/0001-00"
                                    value={cnpjWatch}
                                    onChange={(e) => {
                                        setValue("cnpj", formatCNPJ(e.target.value), {
                                            shouldValidate: true,
                                        });
                                    }}
                                />
                                {errors.cnpj && (
                                    <p className="text-xs text-destructive">{errors.cnpj.message}</p>
                                )}
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="phone">{t("form.phone")}</Label>
                                <Input
                                    id="phone"
                                    disabled={isSubmitting}
                                    placeholder="(41) 3333-3333"
                                    value={phoneWatch}
                                    onChange={(e) => {
                                        setValue("phone", formatPhone(e.target.value), {
                                            shouldValidate: true,
                                        });
                                    }}
                                />
                                {errors.phone && (
                                    <p className="text-xs text-destructive">{errors.phone.message}</p>
                                )}
                            </div>
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="email">{t("form.email")}</Label>
                            <Input
                                id="email"
                                type="email"
                                disabled={isSubmitting}
                                placeholder={t("form.emailPlaceholder")}
                                {...register("email")}
                            />
                            {errors.email && (
                                <p className="text-xs text-destructive">{errors.email.message}</p>
                            )}
                        </div>

                        <div className="grid grid-cols-3 gap-3">
                            <div className="col-span-2 space-y-1.5">
                                <Label htmlFor="address">{t("form.address")}</Label>
                                <Input
                                    id="address"
                                    disabled={isSubmitting}
                                    placeholder={t("form.addressPlaceholder")}
                                    {...register("address")}
                                />
                                {errors.address && (
                                    <p className="text-xs text-destructive">{errors.address.message}</p>
                                )}
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="city">{t("form.city")}</Label>
                                <Input
                                    id="city"
                                    disabled={isSubmitting}
                                    placeholder={t("form.cityPlaceholder")}
                                    {...register("city")}
                                />
                                {errors.city && (
                                    <p className="text-xs text-destructive">{errors.city.message}</p>
                                )}
                            </div>
                        </div>
                    </div>

                    <AppSheetFooter>
                        <Button type="button" variant="outline" onClick={onCancel} disabled={isSubmitting}>
                            {t("form.cancel")}
                        </Button>
                        <Button type="submit" disabled={isSubmitting}>
                            {isSubmitting && <Loader2 className="mr-2 size-4 animate-spin" />}
                            {t("form.save")}
                        </Button>
                    </AppSheetFooter>
                </form>
            </TabsContent>

            <TabsContent value="psicologos" data-autosave className="flex-1 flex flex-col space-y-4 pt-1">
                {initialData?.id && onLinkPsychologist && onUnlinkPsychologist && (
                    <div className="space-y-4">
                        <div className="flex gap-2">
                            <Input
                                type="email"
                                placeholder={t("members.emailPlaceholder")}
                                value={newPsyEmail}
                                onChange={(e) => setNewPsyEmail(e.target.value)}
                                disabled={isLinking}
                            />
                            <Button
                                type="button"
                                size="sm"
                                onClick={handleAddPsychologist}
                                disabled={isLinking || !newPsyEmail}
                                className="gap-1.5 shrink-0"
                            >
                                {isLinking ? (
                                    <Loader2 className="size-4 animate-spin" />
                                ) : (
                                    <UserPlus className="size-4" />
                                )}
                                {t("members.invite")}
                            </Button>
                        </div>

                        <div className="rounded-lg border bg-muted/20 divide-y max-h-[350px] overflow-y-auto">
                            {(initialData.psychologists || []).map((psy) => (
                                <div key={psy.id} className="flex items-center justify-between p-3 text-sm">
                                    <div className="space-y-0.5">
                                        <p className="font-medium text-foreground">{psy.name}</p>
                                        <p className="text-xs text-muted-foreground">{psy.email}</p>
                                    </div>
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon"
                                        className="size-8 text-destructive hover:text-destructive hover:bg-destructive/10"
                                        title={t("members.remove")}
                                        onClick={async () => {
                                            if (window.confirm(t("members.confirmRemove", { name: psy.name }))) {
                                                try {
                                                    await onUnlinkPsychologist(psy.id);
                                                    toast.success(t("members.removed"));
                                                } catch (error) {
                                                    toast.error(t("members.removeError", { message: getErrorMessage(error, t("members.tryAgain")) }));
                                                }
                                            }
                                        }}
                                    >
                                        <Trash2 className="size-4" />
                                    </Button>
                                </div>
                            ))}
                            {(initialData.psychologists || []).length === 0 && (
                                <p className="p-4 text-center text-xs text-muted-foreground">
                                    {t("members.empty")}
                                </p>
                            )}
                        </div>
                    </div>
                )}
            </TabsContent>
        </Tabs>
    );
}
