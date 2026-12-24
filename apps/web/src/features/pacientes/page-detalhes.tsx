import { useTranslation } from "react-i18next";
import { AppHeader } from "@/components/layout/app-header";
import { AppSheet } from "@/components/layout/app-sheet";
import { Button } from "@/components/ui/button";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { AccessLog } from "./components/access-log";
import { ClinicalRecordForm, type ClinicalRecordFormValues } from "./components/clinical-record-form";
import { IssueRecordForm } from "./components/issue-record-form";
import type { SendingForm } from "./components/send-form";
import { PatientTimeline } from "./components/patient-timeline";
import { trpc } from "@/lib/trpc";
import { uploadFileToTarget } from "@/utils/upload";
import { ArrowLeft, ClipboardList, Ellipsis, FileOutput, History, Plus, Send } from "lucide-react";
import { lazy, Suspense, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useFeatureFlag } from "@/lib/feature-flags";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

const PatientForms = lazy(() =>
    import("./components/patient-forms").then((m) => ({ default: m.PatientForms }))
);
const PatientBilling = lazy(() =>
    import("./components/patient-billing").then((m) => ({ default: m.PatientBilling }))
);
const PatientBillingActions = lazy(() =>
    import("./components/patient-billing").then((m) => ({ default: m.PatientBillingActions }))
);

export function PatientDetailsPage() {
    const { t } = useTranslation(["pacientes", "formularios"]);
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const [isSheetOpen, setSheetOpen] = useState(false);
    const [isIssueOpen, setIssueOpen] = useState(false);
    const [isAccessLogOpen, setAccessLogOpen] = useState(false);
    const [searchParams] = useSearchParams();
    const [activeTab, setActiveTab] = useState(() => searchParams.get("aba") ?? "prontuario");
    const paymentsEnabled = useFeatureFlag("pagamentos");
    const formsEnabled = useFeatureFlag("formularios");
    const hasTabs = paymentsEnabled || formsEnabled;
    const isTabEnabled =
        (activeTab === "financeiro" && paymentsEnabled) || (activeTab === "formularios" && formsEnabled);
    const currentTab = isTabEnabled ? activeTab : "prontuario";
    const [sendingForm, setSendingForm] = useState<SendingForm | null>(null);
    const [isPaying, setIsPaying] = useState(false);

    const utils = trpc.useUtils();

    const { data: patient, isLoading } = trpc.patient.getById.useQuery(
        { id: id! },
        { enabled: !!id }
    );

    const createMutation = trpc.clinicalRecord.create.useMutation({
        onSuccess: () => {
            toast.success(t("details.recordCreated"));
            utils.clinicalRecord.invalidate();
            setSheetOpen(false);
        },
        onError: (err) => {
            toast.error(t("details.recordCreateError", { message: err.message }));
        },
    });
    const prepareUploadMutation = trpc.clinicalRecord.prepareUpload.useMutation();

    const handleSave = async (data: ClinicalRecordFormValues) => {
        const { file, ...metadata } = data;
        const uploadMetadata = file
            ? await (async () => {
                const target = await prepareUploadMutation.mutateAsync({
                    fileName: file.name,
                    contentType: "application/pdf",
                    fileSize: file.size,
                });
                await uploadFileToTarget(file, target);
                return {
                    storageKey: target.storageKey,
                    fileName: file.name,
                    mimeType: file.type,
                    fileSize: file.size,
                    fileUrl: undefined,
                };
            })()
            : {};

        await createMutation.mutateAsync({
            ...metadata,
            ...uploadMetadata,
        });
    };

    if (isLoading) {
        return (
            <div className="flex-1 p-6">
                <Skeleton className="h-12 w-64 mb-6" />
                <Skeleton className="h-[400px] w-full" />
            </div>
        );
    }

    if (!patient) {
        return (
            <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
                <h2 className="text-xl font-semibold mb-2">{t("details.notFoundTitle")}</h2>
                <p className="text-muted-foreground mb-4">{t("details.notFoundDescription")}</p>
                <Button onClick={() => navigate("/pacientes")}>{t("details.backToList")}</Button>
            </div>
        );
    }

    const formPatients = [{ id: patient.id, nome: patient.nome }];

    return (
        <div className="flex flex-col flex-1 h-full">
            <AppHeader
                title={patient.nome}
                description={t("details.description")}
                icon={ClipboardList}
                actions={
                    <div className="flex items-center gap-2">
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => navigate("/pacientes")}
                            className="gap-2"
                            aria-label={t("actions.back")}
                        >
                            <ArrowLeft className="w-4 h-4" />
                            <span className="hidden sm:inline">{t("actions.back")}</span>
                        </Button>
                        {currentTab === "prontuario" ? (
                            <>
                                <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                        <Button variant="outline" size="sm" className="px-2" aria-label={t("issue.more")}>
                                            <Ellipsis className="size-4" />
                                        </Button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent align="end" className="w-auto">
                                        <DropdownMenuItem onSelect={() => setIssueOpen(true)}>
                                            <FileOutput />
                                            {t("issue.title")}
                                        </DropdownMenuItem>
                                        <DropdownMenuItem onSelect={() => setAccessLogOpen(true)}>
                                            <History />
                                            {t("accessLog.title")}
                                        </DropdownMenuItem>
                                    </DropdownMenuContent>
                                </DropdownMenu>
                                <Button size="sm" onClick={() => setSheetOpen(true)} className="gap-1.5">
                                    <Plus className="size-4" />
                                    {t("details.newRecord")}
                                </Button>
                            </>
                        ) : currentTab === "formularios" ? (
                            <Button size="sm" onClick={() => setSendingForm({ sent: null })} className="gap-1.5">
                                <Send className="size-4" />
                                {t("formularios:send.title")}
                            </Button>
                        ) : (
                            <Suspense fallback={null}>
                                <PatientBillingActions patientId={patient.id} onRegister={() => setIsPaying(true)} />
                            </Suspense>
                        )}
                    </div>
                }
            />

            <div className="flex flex-col flex-1 min-h-0 gap-4 p-4 lg:p-6 overflow-hidden">
                {hasTabs ? (
                    <Tabs value={currentTab} onValueChange={setActiveTab} className="flex flex-col flex-1 min-h-0 gap-4">
                        <TabsList className={cn("grid w-full", paymentsEnabled && formsEnabled ? "max-w-sm grid-cols-3" : "max-w-xs grid-cols-2")}>
                            <TabsTrigger value="prontuario">{t("details.tabRecords")}</TabsTrigger>
                            {formsEnabled && <TabsTrigger value="formularios">{t("details.tabForms")}</TabsTrigger>}
                            {paymentsEnabled && <TabsTrigger value="financeiro">{t("details.tabFinances")}</TabsTrigger>}
                        </TabsList>
                        <TabsContent value="prontuario" className="flex-1 min-h-0 overflow-hidden outline-none">
                            <PatientTimeline patientId={patient.id} />
                        </TabsContent>
                        <TabsContent value="formularios" className="flex-1 min-h-0 overflow-auto outline-none">
                            {currentTab === "formularios" && (
                                <Suspense fallback={<Skeleton className="h-64 w-full" />}>
                                    <PatientForms patientId={patient.id} sending={sendingForm} onSendingChange={setSendingForm} />
                                </Suspense>
                            )}
                        </TabsContent>
                        <TabsContent value="financeiro" className="flex-1 min-h-0 overflow-auto outline-none">
                            {currentTab === "financeiro" && (
                                <Suspense fallback={<Skeleton className="h-64 w-full" />}>
                                    <PatientBilling patientId={patient.id} isPaying={isPaying} onPayingChange={setIsPaying} />
                                </Suspense>
                            )}
                        </TabsContent>
                    </Tabs>
                ) : (
                    <div className="flex-1 min-h-0 overflow-hidden">
                        <PatientTimeline patientId={patient.id} />
                    </div>
                )}
            </div>

            <AppSheet
                open={isSheetOpen}
                onOpenChange={setSheetOpen}
                title={t("details.newRecord")}
            >
                <ClinicalRecordForm
                    onSave={handleSave}
                    onCancel={() => setSheetOpen(false)}
                    patients={formPatients}
                    initialData={{
                        title: "",
                        category: "evolucao",
                        patientId: id!,
                    }}
                />
            </AppSheet>

            <AppSheet
                open={isIssueOpen}
                onOpenChange={setIssueOpen}
                title={t("issue.title")}
                description={t("issue.description")}
            >
                <IssueRecordForm patientId={patient.id} onClose={() => setIssueOpen(false)} />
            </AppSheet>

            <AppSheet
                open={isAccessLogOpen}
                onOpenChange={setAccessLogOpen}
                title={t("accessLog.title")}
                description={t("accessLog.description")}
            >
                <AccessLog patientId={patient.id} />
            </AppSheet>
        </div>
    );
}
