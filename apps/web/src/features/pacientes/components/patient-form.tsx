import { useTranslation } from "react-i18next";
import { AppSheetFooter } from "@/components/layout/app-sheet";
import { logger } from "@/lib/logger";
import { useForm, useWatch, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { TFunction } from "i18next";
import * as z from "zod/v3";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, User, MapPin, Users, FileSignature } from "lucide-react";
import { formatCPF, formatPhone, formatCEP, formatRG } from "@/utils/format";
import { useMemo, useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { tabWithError, type PatientFormTab } from "../patient-form-tabs";
import { DatePicker } from "@/components/date-picker";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";

const createPatientSchema = (t: TFunction<"pacientes">) =>
    z.object({
        nome: z.string().min(3, t("form.nameMin")),
        email: z.string().email(t("form.emailInvalid")).or(z.literal("")).optional().nullable(),
        telefone: z
            .string()
            .optional()
            .nullable()
            .refine((v) => !v || v.replace(/\D/g, "").length >= 10, t("form.phoneInvalid")),
        dataNascimento: z.date().optional().nullable(),
        cidade: z.string().optional().nullable(),
        cpf: z
            .string()
            .optional()
            .nullable()
            .refine((v) => !v || v.replace(/\D/g, "").length === 11, t("form.cpfInvalid")),

        nomeSocial: z.string().optional().nullable(),
        rg: z.string().optional().nullable(),
        profissao: z.string().optional().nullable(),

        endereco: z.string().optional().nullable(),
        cep: z.string().optional().nullable(),
        uf: z.string().optional().nullable(),
        contatoEmergencia: z.string().optional().nullable(),

        respLegalNome: z.string().optional().nullable(),
        respLegalParentesco: z.string().optional().nullable(),
        respLegalCpf: z.string().optional().nullable(),
        respLegalTelefone: z.string().optional().nullable(),
        respLegalEmail: z.string().optional().nullable(),

        valorSessao: z.string().or(z.number()).optional().nullable(),
        modeloCobranca: z.string().optional().nullable(),
        servicoContratadoTipo: z.string().optional().nullable(),
        dataInicioAcompanhamento: z.date().optional().nullable(),
        formaPagamento: z.string().optional().nullable(),
        formaPagamentoDetalhe: z.string().optional().nullable(),
        responsavelFinanceiroTipo: z.string().optional().nullable(),
        responsavelFinanceiroDetalhe: z.string().optional().nullable(),
        origemContato: z.string().optional().nullable(),
        origemContatoDetalhe: z.string().optional().nullable(),
    });

export type PatientFormValues = z.infer<ReturnType<typeof createPatientSchema>>;

interface NewPatientFormProps {
    onSave: (patient: PatientFormValues) => Promise<void>;
    onCancel: () => void;
    initialData?: Partial<PatientFormValues>;
}

export function NewPatientForm({ onSave, onCancel, initialData }: NewPatientFormProps) {
    const { t } = useTranslation("pacientes");
    const schema = useMemo(() => createPatientSchema(t), [t]);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [activeTab, setActiveTab] = useState<PatientFormTab>("identidade");

    const {
        register,
        handleSubmit,
        setValue,
        control,
        formState: { errors },
    } = useForm<PatientFormValues>({
        resolver: zodResolver(schema),
        defaultValues: {
            nome: initialData?.nome || "",
            email: initialData?.email || "",
            telefone: initialData?.telefone || "",
            dataNascimento: initialData?.dataNascimento ? new Date(initialData.dataNascimento) : undefined,
            cidade: initialData?.cidade || "",
            cpf: initialData?.cpf || "",

            nomeSocial: initialData?.nomeSocial || "",
            rg: initialData?.rg || "",
            profissao: initialData?.profissao || "",

            endereco: initialData?.endereco || "",
            cep: initialData?.cep || "",
            uf: initialData?.uf || "",
            contatoEmergencia: initialData?.contatoEmergencia || "",

            respLegalNome: initialData?.respLegalNome || "",
            respLegalParentesco: initialData?.respLegalParentesco || "",
            respLegalCpf: initialData?.respLegalCpf || "",
            respLegalTelefone: initialData?.respLegalTelefone || "",
            respLegalEmail: initialData?.respLegalEmail || "",

            valorSessao: initialData?.valorSessao || "",
            modeloCobranca: initialData?.modeloCobranca || "sessao_avulsa",
            servicoContratadoTipo: initialData?.servicoContratadoTipo || "online",
            dataInicioAcompanhamento: initialData?.dataInicioAcompanhamento ? new Date(initialData.dataInicioAcompanhamento) : null,
            formaPagamento: initialData?.formaPagamento || "pix",
            formaPagamentoDetalhe: initialData?.formaPagamentoDetalhe || "",
            responsavelFinanceiroTipo: initialData?.responsavelFinanceiroTipo || "paciente",
            responsavelFinanceiroDetalhe: initialData?.responsavelFinanceiroDetalhe || "",
            origemContato: initialData?.origemContato || "outro",
            origemContatoDetalhe: initialData?.origemContatoDetalhe || "",
        },
    });

    const [
        cpfWatch,
        rgWatch,
        telefoneWatch,
        cepWatch,
        respCpfWatch,
        respTelefoneWatch,
        responsavelFinanceiroTipo,
        origemContato,
    ] = useWatch({
        control,
        name: [
            "cpf",
            "rg",
            "telefone",
            "cep",
            "respLegalCpf",
            "respLegalTelefone",
            "responsavelFinanceiroTipo",
            "origemContato",
        ],
    });

    const onSubmitForm = async (data: PatientFormValues) => {
        setIsSubmitting(true);
        try {
            const submissionData = {
                ...data,
                valorSessao: data.valorSessao === "" ? null : data.valorSessao,
            };
            await onSave(submissionData);
        } catch (error) {
            logger.error("Erro ao salvar paciente", error);
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <form onSubmit={handleSubmit(onSubmitForm, (invalid) => setActiveTab((current) => tabWithError(invalid, current)))} className="flex flex-col h-full">
            <Tabs value={activeTab} onValueChange={(tab) => setActiveTab(tab as PatientFormTab)} className="flex-1 flex flex-col w-full space-y-4">
                <TabsList className="grid w-full grid-cols-4 h-auto p-1 bg-muted/50">
                    <TabsTrigger value="identidade" className="flex-col gap-1 py-2 text-[10px] xs:text-xs">
                        <User className="h-4 w-4" /> {t("form.tabIdentity")}
                    </TabsTrigger>
                    <TabsTrigger value="local" className="flex-col gap-1 py-2 text-[10px] xs:text-xs">
                        <MapPin className="h-4 w-4" /> {t("form.tabContact")}
                    </TabsTrigger>
                    <TabsTrigger value="responsavel" className="flex-col gap-1 py-2 text-[10px] xs:text-xs">
                        <Users className="h-4 w-4" /> {t("form.tabGuardian")}
                    </TabsTrigger>
                    <TabsTrigger value="contrato" className="flex-col gap-1 py-2 text-[10px] xs:text-xs">
                        <FileSignature className="h-4 w-4" /> {t("form.tabContract")}
                    </TabsTrigger>
                </TabsList>

                <TabsContent value="identidade" className="flex-1 space-y-4 overflow-y-auto px-1 pt-4">
                    <div className="space-y-1.5">
                        <Label htmlFor="nome">{t("form.name")}</Label>
                        <Input id="nome" disabled={isSubmitting} placeholder={t("form.namePlaceholder")} {...register("nome")} />
                        {errors.nome && <p className="text-xs text-destructive">{errors.nome.message}</p>}
                    </div>

                    <div className="space-y-1.5">
                        <Label htmlFor="nomeSocial">{t("form.socialName")}</Label>
                        <Input id="nomeSocial" disabled={isSubmitting} placeholder={t("form.socialNamePlaceholder")} {...register("nomeSocial")} />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1.5">
                            <Label htmlFor="dataNascimento">{t("form.birthDate")}</Label>
                            <Controller
                                name="dataNascimento"
                                control={control}
                                render={({ field }) => <DatePicker id="dataNascimento" date={field.value ?? undefined} setDate={field.onChange} />}
                            />
                            {errors.dataNascimento && <p className="text-xs text-destructive">{errors.dataNascimento.message}</p>}
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="profissao">{t("form.occupation")}</Label>
                            <Input id="profissao" disabled={isSubmitting} placeholder={t("form.occupationPlaceholder")} {...register("profissao")} />
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1.5">
                            <Label htmlFor="cpf">{t("form.cpf")}</Label>
                            <Input
                                id="cpf"
                                placeholder="000.000.000-00"
                                value={cpfWatch || ""}
                                onChange={(e) => setValue("cpf", formatCPF(e.target.value), { shouldValidate: true })}
                            />
                            {errors.cpf && <p className="text-xs text-destructive">{errors.cpf.message}</p>}
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="rg">{t("form.rg")}</Label>
                            <Input 
                                id="rg" 
                                placeholder="00.000.000-0" 
                                value={rgWatch || ""}
                                onChange={(e) => setValue("rg", formatRG(e.target.value))}
                            />
                        </div>
                    </div>
                </TabsContent>

                <TabsContent value="local" className="flex-1 space-y-4 overflow-y-auto px-1 pt-4">
                    <div className="grid grid-cols-1 gap-3">
                        <div className="space-y-1.5">
                            <Label htmlFor="email">{t("form.email")}</Label>
                            <Input id="email" type="email" placeholder={t("form.emailPlaceholder")} {...register("email")} />
                            {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="telefone">{t("form.phone")}</Label>
                            <Input 
                                id="telefone" 
                                placeholder="(00) 00000-0000" 
                                value={telefoneWatch || ""}
                                onChange={(e) => setValue("telefone", formatPhone(e.target.value), { shouldValidate: true })}
                            />
                            {errors.telefone && <p className="text-xs text-destructive">{errors.telefone.message}</p>}
                        </div>
                    </div>

                    <div className="space-y-1.5 mt-4 border-t pt-4">
                        <Label htmlFor="endereco">{t("form.address")}</Label>
                        <Input id="endereco" placeholder={t("form.addressPlaceholder")} {...register("endereco")} />
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                        <div className="col-span-2 space-y-1.5">
                            <Label htmlFor="cidade">{t("form.city")}</Label>
                            <Input id="cidade" placeholder={t("form.cityPlaceholder")} {...register("cidade")} />
                            {errors.cidade && <p className="text-xs text-destructive">{errors.cidade.message}</p>}
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="uf">{t("form.uf")}</Label>
                            <Input id="uf" maxLength={2} placeholder={t("form.ufPlaceholder")} className="uppercase" {...register("uf")} />
                        </div>
                    </div>

                    <div className="space-y-1.5">
                        <Label htmlFor="cep">{t("form.cep")}</Label>
                        <Input 
                            id="cep" 
                            placeholder="00000-000" 
                            value={cepWatch || ""}
                            onChange={(e) => setValue("cep", formatCEP(e.target.value))}
                        />
                    </div>

                    <div className="space-y-1.5 mt-4 border-t pt-4">
                        <Label htmlFor="contatoEmergencia" className="text-amber-700 dark:text-amber-500">{t("form.emergencyContact")}</Label>
                        <Input id="contatoEmergencia" placeholder={t("form.emergencyContactPlaceholder")} {...register("contatoEmergencia")} />
                    </div>
                </TabsContent>

                <TabsContent value="responsavel" className="flex-1 space-y-4 overflow-y-auto px-1 pt-4">
                    <div className="space-y-1.5">
                        <Label htmlFor="respLegalNome">{t("form.guardianName")}</Label>
                        <Input id="respLegalNome" {...register("respLegalNome")} />
                    </div>
                    <div className="space-y-1.5">
                        <Label htmlFor="respLegalParentesco">{t("form.guardianRelationship")}</Label>
                        <Input id="respLegalParentesco" placeholder={t("form.guardianRelationshipPlaceholder")} {...register("respLegalParentesco")} />
                    </div>
                    <div className="space-y-1.5">
                        <Label htmlFor="respLegalCpf">{t("form.guardianCpf")}</Label>
                        <Input
                            id="respLegalCpf"
                            value={respCpfWatch || ""}
                            onChange={(e) => setValue("respLegalCpf", formatCPF(e.target.value))}
                        />
                    </div>
                    <div className="grid grid-cols-1 gap-3">
                        <div className="space-y-1.5">
                            <Label htmlFor="respLegalTelefone">{t("form.guardianPhone")}</Label>
                            <Input 
                                id="respLegalTelefone" 
                                value={respTelefoneWatch || ""}
                                onChange={(e) => setValue("respLegalTelefone", formatPhone(e.target.value))}
                            />
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="respLegalEmail">{t("form.guardianEmail")}</Label>
                            <Input id="respLegalEmail" type="email" {...register("respLegalEmail")} />
                        </div>
                    </div>
                </TabsContent>

                <TabsContent value="contrato" className="flex-1 space-y-4 overflow-y-auto px-1 pt-1">
                    <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1.5">
                            <Label>{t("form.service")}</Label>
                            <Controller
                                name="servicoContratadoTipo"
                                control={control}
                                render={({ field }) => (
                                    <Select value={field.value || ""} onValueChange={field.onChange}>
                                        <SelectTrigger><SelectValue placeholder={t("form.select")} /></SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="presencial">{t("form.serviceInPerson")}</SelectItem>
                                            <SelectItem value="online">{t("form.serviceOnline")}</SelectItem>
                                        </SelectContent>
                                    </Select>
                                )}
                            />
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="dataInicioAcompanhamento">{t("form.startDate")}</Label>
                            <Controller
                                name="dataInicioAcompanhamento"
                                control={control}
                                render={({ field }) => <DatePicker id="dataInicioAcompanhamento" date={field.value ?? undefined} setDate={field.onChange} />}
                            />
                        </div>
                    </div>

                    <div className="space-y-1.5 mt-2 border-t pt-4">
                        <Label htmlFor="valorSessao" className="font-semibold">{t("form.sessionPrice")}</Label>
                        <Input id="valorSessao" type="number" step="0.01" placeholder="0.00" {...register("valorSessao")} />
                    </div>

                    <div className="space-y-1.5">
                        <Label>{t("form.billingModel")}</Label>
                        <Controller
                            name="modeloCobranca"
                            control={control}
                            render={({ field }) => (
                                <Select value={field.value || "sessao_avulsa"} onValueChange={field.onChange}>
                                    <SelectTrigger aria-label={t("form.billingModel")}><SelectValue /></SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="sessao_avulsa">{t("form.billingPerSession")}</SelectItem>
                                        <SelectItem value="mensal">{t("form.billingMonthly")}</SelectItem>
                                    </SelectContent>
                                </Select>
                            )}
                        />
                    </div>

                    <div className="space-y-1.5">
                        <Label>{t("form.paymentMethod")}</Label>
                        <Controller
                            name="formaPagamento"
                            control={control}
                            render={({ field }) => (
                                <Select value={field.value || ""} onValueChange={field.onChange}>
                                    <SelectTrigger><SelectValue /></SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="pix">{t("form.paymentPix")}</SelectItem>
                                        <SelectItem value="cartao">{t("form.paymentCard")}</SelectItem>
                                        <SelectItem value="transferencia">{t("form.paymentTransfer")}</SelectItem>
                                        <SelectItem value="dinheiro">{t("form.paymentCash")}</SelectItem>
                                        <SelectItem value="outro">{t("form.paymentOther")}</SelectItem>
                                    </SelectContent>
                                </Select>
                            )}
                        />
                    </div>

                    <div className="space-y-1.5">
                        <Label>{t("form.payer")}</Label>
                        <Controller
                            name="responsavelFinanceiroTipo"
                            control={control}
                            render={({ field }) => (
                                <Select value={field.value || ""} onValueChange={field.onChange}>
                                    <SelectTrigger><SelectValue /></SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="paciente">{t("form.payerPatient")}</SelectItem>
                                        <SelectItem value="responsavel">{t("form.payerGuardian")}</SelectItem>
                                        <SelectItem value="outro">{t("form.payerOther")}</SelectItem>
                                    </SelectContent>
                                </Select>
                            )}
                        />
                    </div>

                    {responsavelFinanceiroTipo === "outro" && (
                        <div className="bg-muted/30 p-3 rounded border animate-in slide-in-from-top-2">
                            <Label htmlFor="responsavelFinanceiroDetalhe" className="text-xs font-medium">{t("form.payerDetail")}</Label>
                            <Input
                                id="responsavelFinanceiroDetalhe"
                                className="mt-1.5"
                                placeholder={t("form.payerDetailPlaceholder")}
                                {...register("responsavelFinanceiroDetalhe")}
                            />
                        </div>
                    )}

                    <div className="space-y-1.5 mt-2 border-t pt-4">
                        <Label>{t("form.source")}</Label>
                        <Controller
                            name="origemContato"
                            control={control}
                            render={({ field }) => (
                                <Select value={field.value || ""} onValueChange={field.onChange}>
                                    <SelectTrigger><SelectValue /></SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="indicacao">{t("form.sourceReferral")}</SelectItem>
                                        <SelectItem value="redes">{t("form.sourceSocial")}</SelectItem>
                                        <SelectItem value="encaminhamento">{t("form.sourceProfessional")}</SelectItem>
                                        <SelectItem value="outro">{t("form.sourceOther")}</SelectItem>
                                    </SelectContent>
                                </Select>
                            )}
                        />
                    </div>
                    {origemContato === "outro" && (
                        <Input placeholder={t("form.sourceDetailPlaceholder")} {...register("origemContatoDetalhe")} />
                    )}
                </TabsContent>
            </Tabs>

            <AppSheetFooter>
                <Button type="button" variant="outline" onClick={onCancel} disabled={isSubmitting}>
                    {t("actions.cancel")}
                </Button>
                <Button type="submit" disabled={isSubmitting} className="px-6">
                    {isSubmitting && <Loader2 className="mr-2 size-4 animate-spin" />}
                    {t("form.submit")}
                </Button>
            </AppSheetFooter>
        </form>
    );
}

