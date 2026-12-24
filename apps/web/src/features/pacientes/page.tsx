import { useTranslation } from "react-i18next";
import { useMemo, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { AppHeader } from "@/components/layout/app-header";
import { Button } from "@/components/ui/button";
import { Users, Plus, UploadCloud, ArrowRight, Loader2 } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { NewPatientForm, type PatientFormValues } from "./components/patient-form";
import { PatientsTable, type Patient } from "./components/patients-table";
import { mapCsvRowsToPatients, patientCsvFields } from "./csv-import";
import { CsvColumnMapper } from "@/components/csv-import/csv-column-mapper";
import { useCsvImport } from "@/components/csv-import/use-csv-import";
import { AppSheet } from "@/components/layout/app-sheet";

import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import { logger } from "@/lib/logger";

export function PacientesPage() {
    const { t } = useTranslation("pacientes");
    const [isSheetOpen, setSheetOpen] = useState(false);
    const [editingPatient, setEditingPatient] = useState<Patient | null>(null);
    const [activeTab, setActiveTab] = useState("lista");
    const csvFields = useMemo(() => patientCsvFields(t), [t]);
    const csv = useCsvImport(csvFields);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const navigate = useNavigate();

    const { data: dbPatients, isPending } = trpc.patient.list.useQuery();
    const utils = trpc.useUtils();
    const invalidatePatientData = () => {
        utils.patient.invalidate();
        utils.appointment.invalidate();
        utils.financial.invalidate();
        utils.billing.invalidate();
        utils.document.invalidate();
        utils.clinicalRecord.invalidate();
    };

    const createPatientMutation = trpc.patient.create.useMutation({
        onSuccess: () => {
            toast.success(t("toast.created"));
            utils.patient.invalidate();
        },
        onError: (err) => toast.error(t("toast.createError", { message: err.message })),
    });

    const updatePatientMutation = trpc.patient.update.useMutation({
        onSuccess: () => {
            toast.success(t("toast.updated"));
            invalidatePatientData();
        },
        onError: (err) => toast.error(t("toast.updateError", { message: err.message })),
    });

    const deletePatientMutation = trpc.patient.delete.useMutation({
        onSuccess: () => {
            toast.success(t("toast.deleted"));
            invalidatePatientData();
        },
        onError: (err) => toast.error(t("toast.deleteError", { message: err.message })),
    });

    const createManyMutation = trpc.patient.createMany.useMutation({
        onSuccess: (data) => {
            toast.success(t("toast.imported", { count: data.count }));
            csv.reset();
            utils.patient.invalidate();
            setActiveTab("lista");
        },
        onError: (err) => toast.error(t("toast.importError", { message: err.message })),
    });
    const isImporting = createManyMutation.isPending;

    const handleSavePatient = async (newPatient: PatientFormValues) => {
        try {
            if (editingPatient) {
                await updatePatientMutation.mutateAsync({ id: editingPatient.id, ...newPatient });
            } else {
                await createPatientMutation.mutateAsync(newPatient);
            }
            setSheetOpen(false);
            setEditingPatient(null);
        } catch (error) {
            logger.error("Erro ao salvar paciente", error);
        }
    };

    const handleDeletePatient = async (id: string, name: string) => {
        if (window.confirm(t("list.deleteConfirm", { name }))) {
            try {
                await deletePatientMutation.mutateAsync({ id });
            } catch (error) {
                logger.error("Erro ao excluir paciente", error);
            }
        }
    };

    const handleLoadFile = async (file: File) => {
        if (await csv.loadFile(file)) setActiveTab("importacao");
    };

    const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;
        void handleLoadFile(file);
        if (fileInputRef.current) fileInputRef.current.value = "";
    };

    const handleConfirmImport = () => {
        if (!csv.csvData || !csv.isMappingComplete) return;
        createManyMutation.mutate(mapCsvRowsToPatients(csv.csvData.rows, csv.mappings));
    };

    return (
        <>
            <AppHeader
                title={t("list.title")}
                description={t("list.description")}
                icon={Users}
                actions={
                    <div className="flex items-center gap-2">
                        <input
                            type="file"
                            ref={fileInputRef}
                            className="hidden"
                            accept=".csv"
                            onChange={handleFileSelect}
                        />
                        <Button
                            variant="outline"
                            size="sm"
                            className="gap-1.5 hidden sm:flex"
                            onClick={() => fileInputRef.current?.click()}
                        >
                            <UploadCloud className="size-4" />
                            {t("list.importCsv")}
                        </Button>
                        <Button
                            size="sm"
                            onClick={() => {
                                setEditingPatient(null);
                                setSheetOpen(true);
                            }}
                            className="gap-1.5"
                            id="btn-new-patient"
                        >
                            <Plus className="size-4" />
                            {t("list.new")}
                        </Button>
                    </div>
                }
            />

            <div className="flex flex-1 flex-col gap-4 p-4 lg:p-6">
                <Tabs value={activeTab} onValueChange={setActiveTab} className="flex flex-col flex-1 space-y-4">
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                        <TabsList className="grid w-full max-w-xs grid-cols-2">
                            <TabsTrigger value="lista">{t("list.tabList")}</TabsTrigger>
                            <TabsTrigger value="importacao" className="relative">
                                {t("list.tabImport")}
                                {csv.csvData && (
                                    <span className="absolute top-1 right-1 size-2 bg-primary rounded-full animate-pulse" />
                                )}
                            </TabsTrigger>
                        </TabsList>

                        {activeTab === "importacao" && csv.csvData && (
                            <div className="flex items-center gap-2 animate-in fade-in slide-in-from-right-4">
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={csv.reset}
                                    disabled={isImporting}
                                >
                                    {t("actions.cancel")}
                                </Button>
                                <Button
                                    size="sm"
                                    className="gap-1.5 shadow-sm min-w-30"
                                    disabled={!csv.isMappingComplete || isImporting}
                                    onClick={handleConfirmImport}
                                >
                                    {isImporting ? (
                                        <Loader2 className="size-3.5 animate-spin" />
                                    ) : (
                                        t("list.importCount", { mapped: csv.mappedRequiredCount, required: csv.requiredCount })
                                    )}
                                    {!isImporting && <ArrowRight className="size-3.5" />}
                                </Button>
                            </div>
                        )}
                    </div>

                    <TabsContent value="lista" className="outline-none">
                        <PatientsTable
                            patients={dbPatients ?? []}
                            isLoading={isPending}
                            onEdit={(patient) => {
                                setEditingPatient(patient);
                                setSheetOpen(true);
                            }}
                            onDelete={handleDeletePatient}
                            onViewProfile={(patient) => navigate(`/pacientes/${patient.id}`)}
                        />
                    </TabsContent>

                    <TabsContent value="importacao" className="flex-1 flex flex-col space-y-4 outline-none">
                        <CsvColumnMapper
                            fields={csvFields}
                            csvData={csv.csvData}
                            mappings={csv.mappings}
                            onMappingChange={csv.setMapping}
                            onFileSelect={handleLoadFile}
                        />
                    </TabsContent>
                </Tabs>
            </div>

            <AppSheet
                open={isSheetOpen}
                onOpenChange={(open) => {
                    setSheetOpen(open);
                    if (!open) setEditingPatient(null);
                }}
                title={editingPatient ? t("list.edit") : t("list.new")}
            >
                <NewPatientForm
                    key={editingPatient ? editingPatient.id : "new"}
                    onSave={handleSavePatient}
                    onCancel={() => {
                        setSheetOpen(false);
                        setEditingPatient(null);
                    }}
                    initialData={editingPatient ?? undefined}
                />
            </AppSheet>
        </>
    );
}
