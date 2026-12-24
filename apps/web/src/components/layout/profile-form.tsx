import { useMarkSheetChanged } from "@/components/layout/app-sheet-context";
import { AppSheetFooter } from "@/components/layout/app-sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { applyTheme, type ThemeConfig } from "@/lib/theme";
import { trpc, type RouterOutputs } from "@/lib/trpc";
import { validateWorkSchedule, type WorkSchedule } from "@/lib/work-schedule";
import { formatCEP, formatCPF, formatCRP, formatPhone } from "@/utils/format";
import { zodResolver } from "@hookform/resolvers/zod";
import type { TFunction } from "i18next";
import { Clock, Loader2, Mail, Palette, Receipt, Shield, User } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import * as z from "zod/v3";
import { ReminderSettings } from "@/components/reminder-settings";
import { ChangeEmailDialog } from "./change-email-dialog";
import { LocaleSelect } from "@/components/locale-select";
import { ProfileSecuritySection } from "./profile-security-section";
import { HEX_RE, ProfileThemeFields } from "./profile-theme-fields";
import type { ProfileTab } from "@/lib/profile-sheet";
import { WorkScheduleEditor } from "./work-schedule-editor";

const createProfileSchema = (t: TFunction<"perfil">) =>
    z.object({
        name: z.string().min(3, t("account.nameRequired")),
        phone: z.string().optional().nullable(),
        crp: z.string().optional().nullable(),
        city: z.string().optional().nullable(),
        pixKey: z.string().max(77, t("receipts.pixKeyMax")).optional().nullable(),
        cpf: z
            .string()
            .optional()
            .nullable()
            .refine((v) => !v || v.replace(/\D/g, "").length === 11, t("receipts.cpfInvalid")),
        addressZip: z.string().optional().nullable(),
        addressStreet: z.string().max(120).optional().nullable(),
        addressNumber: z.string().max(20).optional().nullable(),
        addressComplement: z.string().max(60).optional().nullable(),
        addressDistrict: z.string().max(60).optional().nullable(),
        state: z
            .string()
            .optional()
            .nullable()
            .refine((v) => !v || /^[A-Za-z]{2}$/.test(v), t("receipts.stateInvalid")),
        reminderDefaultEnabled: z.boolean(),
        reminderDefaultMinutesBefore: z.number().int().positive(),
    });

type ProfileValues = z.infer<ReturnType<typeof createProfileSchema>>;

type Profile = NonNullable<RouterOutputs["psychologist"]["me"]>;

interface ProfileFormProps {
    initialTab?: ProfileTab;
    onSuccess?: () => void;
    onCancel?: () => void;
}

function fromProfile(profile: Profile): ProfileValues {
    return {
        name: profile.name || "",
        phone: formatPhone(profile.phone || ""),
        crp: formatCRP(profile.crp || ""),
        city: profile.city || "",
        pixKey: profile.pixKey || "",
        cpf: formatCPF(profile.cpf || ""),
        addressZip: formatCEP(profile.addressZip || ""),
        addressStreet: profile.addressStreet || "",
        addressNumber: profile.addressNumber || "",
        addressComplement: profile.addressComplement || "",
        addressDistrict: profile.addressDistrict || "",
        state: profile.state || "",
        reminderDefaultEnabled: profile.reminderDefaultEnabled,
        reminderDefaultMinutesBefore: profile.reminderDefaultMinutesBefore,
    };
}

function validHex(value: string | undefined) {
    return value && HEX_RE.test(value) ? value : undefined;
}

export function ProfileForm({ initialTab, onSuccess, onCancel }: ProfileFormProps) {
    const { t } = useTranslation("perfil");
    const { data: profile, isLoading } = trpc.psychologist.me.useQuery();

    if (isLoading) {
        return (
            <div className="flex items-center justify-center h-32">
                <Loader2 className="size-6 animate-spin text-muted-foreground" />
            </div>
        );
    }

    if (!profile) {
        return (
            <p className="py-8 text-center text-sm text-muted-foreground">
                {t("loadError")}
            </p>
        );
    }

    return <ProfileFormFields key={profile.id} profile={profile} initialTab={initialTab} onSuccess={onSuccess} onCancel={onCancel} />;
}

function ProfileFormFields({ profile, initialTab = "perfil", onSuccess, onCancel }: ProfileFormProps & { profile: Profile }) {
    const { t } = useTranslation(["perfil", "common"]);
    const markSheetChanged = useMarkSheetChanged();
    const schema = useMemo(() => createProfileSchema(t), [t]);
    const [themeConfig, setThemeConfig] = useState<ThemeConfig>(() => (profile.themeConfig ?? {}) as ThemeConfig);
    const [workSchedule, setWorkSchedule] = useState<WorkSchedule | null>(() => profile.workSchedule ?? null);
    const [activeTab, setActiveTab] = useState<string>(initialTab);
    const [emailDialogOpen, setEmailDialogOpen] = useState(false);
    const savedThemeRef = useRef<ThemeConfig | null>((profile.themeConfig ?? null) as ThemeConfig | null);
    const previewingRef = useRef(false);
    const utils = trpc.useUtils();

    const updateMutation = trpc.psychologist.updateProfile.useMutation({
        onSuccess: (_data, variables) => {
            const saved = variables.themeConfig ?? null;
            savedThemeRef.current = saved;
            previewingRef.current = false;
            applyTheme(saved);
            toast.success(t("updated"));
            utils.psychologist.me.invalidate();
            utils.appointment.freeSlots.invalidate();
            utils.appointment.checkSlot.invalidate();
            onSuccess?.();
        },
        onError: (err) => {
            toast.error(t("updateError", { message: err.message }));
        },
    });
    const isSubmitting = updateMutation.isPending;

    const onInvalid = (fieldErrors: Partial<Record<keyof ProfileValues, unknown>>) => {
        if (fieldErrors.name) setActiveTab("perfil");
        else if (fieldErrors.cpf || fieldErrors.state || fieldErrors.pixKey) setActiveTab("recibos");
    };

    const { register, control, handleSubmit, setValue, formState: { errors } } = useForm<ProfileValues>({
        resolver: zodResolver(schema),
        defaultValues: fromProfile(profile),
    });
    const [reminderDefaultEnabled, reminderDefaultMinutesBefore] = useWatch({
        control,
        name: ["reminderDefaultEnabled", "reminderDefaultMinutesBefore"],
    });

    useEffect(
        () => () => {
            if (previewingRef.current) applyTheme(savedThemeRef.current);
        },
        []
    );

    function handleThemeChange(next: ThemeConfig) {
        previewingRef.current = true;
        markSheetChanged();
        setThemeConfig(next);
        applyTheme(next);
    }

    const onSubmit = (data: ProfileValues) => {
        const scheduleError = workSchedule ? validateWorkSchedule(workSchedule) : null;
        if (scheduleError) {
            setActiveTab("expediente");
            toast.error(scheduleError);
            return;
        }
        updateMutation.mutate({
            name: data.name,
            phone: data.phone || undefined,
            crp: data.crp || undefined,
            city: data.city || undefined,
            pixKey: data.pixKey?.trim() ?? "",
            cpf: data.cpf ?? "",
            addressZip: data.addressZip ?? "",
            addressStreet: data.addressStreet ?? "",
            addressNumber: data.addressNumber ?? "",
            addressComplement: data.addressComplement ?? "",
            addressDistrict: data.addressDistrict ?? "",
            state: data.state ?? "",
            themeConfig: {
                primary: validHex(themeConfig.primary),
                sidebar: validHex(themeConfig.sidebar),
                button: validHex(themeConfig.button),
                tableHeader: validHex(themeConfig.tableHeader),
                illustrations: themeConfig.illustrations === false ? false : undefined,
            },
            workSchedule,
            reminderDefaultEnabled: data.reminderDefaultEnabled,
            reminderDefaultMinutesBefore: data.reminderDefaultMinutesBefore,
        });
    };

    return (
        <form onSubmit={handleSubmit(onSubmit, onInvalid)} className="flex flex-col h-full">
            <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col w-full space-y-4">
                <TabsList className="grid w-full grid-cols-3 sm:grid-cols-5 h-auto p-1 bg-muted/50">
                    <TabsTrigger value="perfil" className="min-w-0 flex-col gap-1 whitespace-normal px-1 py-2 text-[10px] leading-tight xs:text-xs">
                        <User className="h-4 w-4" /> {t("tabs.profile")}
                    </TabsTrigger>
                    <TabsTrigger value="recibos" className="min-w-0 flex-col gap-1 whitespace-normal px-1 py-2 text-[10px] leading-tight xs:text-xs">
                        <Receipt className="h-4 w-4" /> {t("tabs.receipts")}
                    </TabsTrigger>
                    <TabsTrigger value="expediente" className="min-w-0 flex-col gap-1 whitespace-normal px-1 py-2 text-[10px] leading-tight xs:text-xs">
                        <Clock className="h-4 w-4" /> {t("tabs.schedule")}
                    </TabsTrigger>
                    <TabsTrigger value="customizacao" className="min-w-0 flex-col gap-1 whitespace-normal px-1 py-2 text-[10px] leading-tight xs:text-xs">
                        <Palette className="h-4 w-4" /> {t("tabs.theme")}
                    </TabsTrigger>
                    <TabsTrigger value="seguranca" className="min-w-0 flex-col gap-1 whitespace-normal px-1 py-2 text-[10px] leading-tight xs:text-xs">
                        <Shield className="h-4 w-4" /> {t("tabs.security")}
                    </TabsTrigger>
                </TabsList>

                <TabsContent value="perfil" className="flex-1 space-y-4 overflow-y-auto px-1 pt-4">
                    <div className="space-y-2">
                        <Label htmlFor="name">{t("account.name")}</Label>
                        <Input id="name" {...register("name")} placeholder={t("account.namePlaceholder")} />
                        {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="account-email">{t("account.email")}</Label>
                        <div className="flex gap-2">
                            <Input id="account-email" value={profile.email} readOnly className="bg-muted/50" />
                            <Button type="button" variant="outline" onClick={() => setEmailDialogOpen(true)}>
                                <Mail className="mr-2 size-4" />
                                {t("account.changeEmail")}
                            </Button>
                        </div>
                        <ChangeEmailDialog
                            currentEmail={profile.email}
                            open={emailDialogOpen}
                            onOpenChange={setEmailDialogOpen}
                        />
                    </div>

                    <div data-autosave className="flex items-center justify-between rounded-lg border px-3 py-2">
                        <Label htmlFor="locale">{t("common:language.label")}</Label>
                        <LocaleSelect id="locale" />
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="crp">{t("account.crp")}</Label>
                        <Controller
                            control={control}
                            name="crp"
                            render={({ field }) => (
                                <Input
                                    id="crp"
                                    ref={field.ref}
                                    name={field.name}
                                    onBlur={field.onBlur}
                                    value={field.value ?? ""}
                                    onChange={(e) => field.onChange(formatCRP(e.target.value))}
                                    inputMode="numeric"
                                    placeholder={t("account.crpPlaceholder")}
                                />
                            )}
                        />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="phone">{t("account.phone")}</Label>
                            <Controller
                                control={control}
                                name="phone"
                                render={({ field }) => (
                                    <Input
                                        id="phone"
                                        ref={field.ref}
                                        name={field.name}
                                        onBlur={field.onBlur}
                                        value={field.value ?? ""}
                                        onChange={(e) => field.onChange(formatPhone(e.target.value))}
                                        type="tel"
                                        inputMode="tel"
                                        placeholder="(00) 00000-0000"
                                    />
                                )}
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="city">{t("account.city")}</Label>
                            <Input id="city" {...register("city")} placeholder={t("account.cityPlaceholder")} />
                        </div>
                    </div>

                </TabsContent>

                <TabsContent value="recibos" className="flex-1 space-y-4 overflow-y-auto px-1 pt-4">
                    <div className="space-y-4">
                        <div>
                            <p className="text-sm font-medium">{t("receipts.title")}</p>
                            <p className="text-xs text-muted-foreground">
                                {t("receipts.description")}
                            </p>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label htmlFor="cpf">{t("receipts.cpf")}</Label>
                                <Controller
                                    control={control}
                                    name="cpf"
                                    render={({ field }) => (
                                        <Input
                                            id="cpf"
                                            ref={field.ref}
                                            name={field.name}
                                            onBlur={field.onBlur}
                                            value={field.value ?? ""}
                                            onChange={(e) => field.onChange(formatCPF(e.target.value))}
                                            inputMode="numeric"
                                            placeholder="000.000.000-00"
                                        />
                                    )}
                                />
                                {errors.cpf && <p className="text-xs text-destructive">{errors.cpf.message}</p>}
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="addressZip">{t("receipts.zip")}</Label>
                                <Controller
                                    control={control}
                                    name="addressZip"
                                    render={({ field }) => (
                                        <Input
                                            id="addressZip"
                                            ref={field.ref}
                                            name={field.name}
                                            onBlur={field.onBlur}
                                            value={field.value ?? ""}
                                            onChange={(e) => field.onChange(formatCEP(e.target.value))}
                                            inputMode="numeric"
                                            placeholder="00000-000"
                                        />
                                    )}
                                />
                            </div>
                        </div>
                        <div className="grid grid-cols-3 gap-4">
                            <div className="space-y-2 col-span-2">
                                <Label htmlFor="addressStreet">{t("receipts.street")}</Label>
                                <Input id="addressStreet" {...register("addressStreet")} placeholder={t("receipts.streetPlaceholder")} />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="addressNumber">{t("receipts.number")}</Label>
                                <Input id="addressNumber" {...register("addressNumber")} />
                            </div>
                        </div>
                        <div className="grid grid-cols-3 gap-4">
                            <div className="space-y-2">
                                <Label htmlFor="addressComplement">{t("receipts.complement")}</Label>
                                <Input id="addressComplement" {...register("addressComplement")} placeholder={t("receipts.complementPlaceholder")} />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="addressDistrict">{t("receipts.district")}</Label>
                                <Input id="addressDistrict" {...register("addressDistrict")} />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="state">{t("receipts.state")}</Label>
                                <Input id="state" {...register("state")} maxLength={2} placeholder={"SP"} className="uppercase" />
                                {errors.state && <p className="text-xs text-destructive">{errors.state.message}</p>}
                            </div>
                        </div>
                    </div>

                    <div className="space-y-2 border-t pt-4">
                        <Label htmlFor="pixKey">{t("receipts.pixKey")}</Label>
                        <Input id="pixKey" {...register("pixKey")} placeholder={t("receipts.pixKeyPlaceholder")} />
                        <p className="text-xs text-muted-foreground">
                            {t("receipts.pixKeyHint")}
                        </p>
                        {errors.pixKey && <p className="text-xs text-destructive">{errors.pixKey.message}</p>}
                    </div>
                </TabsContent>

                <TabsContent value="expediente" className="flex-1 space-y-4 overflow-y-auto px-1 pt-4">
                    <WorkScheduleEditor value={workSchedule} onChange={setWorkSchedule} />

                    <div className="border-t pt-4">
                        <ReminderSettings
                            idPrefix="reminderDefault"
                            title={t("reminder.title")}
                            description={t("reminder.description")}
                            enabled={reminderDefaultEnabled}
                            minutesBefore={reminderDefaultMinutesBefore}
                            onEnabledChange={(v) => setValue("reminderDefaultEnabled", v, { shouldDirty: true })}
                            onMinutesBeforeChange={(v) =>
                                setValue("reminderDefaultMinutesBefore", v, { shouldDirty: true })
                            }
                            disabled={isSubmitting}
                        />
                    </div>
                </TabsContent>

                <TabsContent value="customizacao" className="flex-1 space-y-4 overflow-y-auto px-1 pt-4">
                    <ProfileThemeFields value={themeConfig} onChange={handleThemeChange} />
                </TabsContent>

                <TabsContent value="seguranca" className="flex-1 space-y-4 overflow-y-auto px-1 pt-4">
                    <ProfileSecuritySection />
                </TabsContent>
            </Tabs>

            <AppSheetFooter>
                <Button type="button" variant="outline" onClick={onCancel} disabled={isSubmitting}>
                    {t("cancel")}
                </Button>
                <Button type="submit" disabled={isSubmitting}>
                    {isSubmitting && <Loader2 className="mr-2 size-4 animate-spin" />}
                    {t("save")}
                </Button>
            </AppSheetFooter>
        </form>
    );
}
