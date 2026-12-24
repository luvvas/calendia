import { useTranslation } from "react-i18next";
import { useState } from "react";
import { toast } from "sonner";
import { AppSheet } from "@/components/layout/app-sheet";
import { LoadError } from "@/components/load-error";
import { Skeleton } from "@/components/ui/skeleton";
import { trpc } from "@/lib/trpc";
import { uploadFileToTarget } from "@/utils/upload";
import { ClinicalRecordForm, type ClinicalRecordFormValues } from "./clinical-record-form";

interface RecordSheetProps {
    patientId: string;
    recordId?: string;
    open: boolean;
    onClose: () => void;
}

export function RecordSheet({ patientId, recordId, open, onClose }: RecordSheetProps) {
    const { t } = useTranslation("pacientes");
    const [isSaving, setIsSaving] = useState(false);
    return (
        <AppSheet
            open={open}
            onOpenChange={(next) => !next && onClose()}
            isSaving={isSaving}
            title={recordId ? t("details.editRecord") : t("details.newRecord")}
        >
            <RecordSheetContent patientId={patientId} recordId={recordId} onClose={onClose} onSavingChange={setIsSaving} />
        </AppSheet>
    );
}

interface RecordSheetContentProps extends Omit<RecordSheetProps, "open"> {
    onSavingChange: (isSaving: boolean) => void;
}

function RecordSheetContent({ patientId, recordId, onClose, onSavingChange }: RecordSheetContentProps) {
    const { t } = useTranslation(["pacientes", "common"]);
    const utils = trpc.useUtils();
    const { data: record, isPending, refetch } = trpc.clinicalRecord.getById.useQuery(
        { id: recordId ?? "" },
        { enabled: !!recordId, gcTime: 0, staleTime: Infinity, refetchOnWindowFocus: false, refetchOnReconnect: false }
    );
    const prepareUpload = trpc.clinicalRecord.prepareUpload.useMutation();
    const saved = (message: string) => {
        toast.success(message);
        void utils.clinicalRecord.invalidate();
        onClose();
    };
    const create = trpc.clinicalRecord.create.useMutation({
        onSuccess: () => saved(t("details.recordCreated")),
        onError: (err) => toast.error(t("details.recordCreateError", { message: err.message })),
    });
    const update = trpc.clinicalRecord.update.useMutation({
        onSuccess: () => saved(t("details.recordUpdated")),
        onError: (err) => toast.error(t("details.recordUpdateError", { message: err.message })),
    });

    const upload = async (file: File) => {
        try {
            const target = await prepareUpload.mutateAsync({
                fileName: file.name,
                contentType: "application/pdf",
                fileSize: file.size,
            });
            await uploadFileToTarget(file, target);
            return { storageKey: target.storageKey, fileName: file.name, mimeType: file.type, fileSize: file.size };
        } catch (error) {
            toast.error(t("common:errors.upload"));
            throw error;
        }
    };

    const handleSave = async ({ file, removeFile, ...values }: ClinicalRecordFormValues) => {
        onSavingChange(true);
        try {
            const data = { ...values, ...(file && (await upload(file))) };
            if (recordId) await update.mutateAsync({ id: recordId, ...data, removeFile });
            else await create.mutateAsync({ patientId, ...data });
        } finally {
            onSavingChange(false);
        }
    };

    if (recordId && isPending) return <Skeleton className="mb-5 h-64 w-full" />;
    if (recordId && !record) return <LoadError onRetry={() => void refetch()} />;
    if (record?.isUnreadable) return <p className="text-sm text-destructive">{t("timeline.unreadable")}</p>;

    return (
        <ClinicalRecordForm
            onSave={handleSave}
            onCancel={onClose}
            initialData={
                record
                    ? {
                          title: record.title,
                          category: record.category,
                          dateOfService: record.dateOfService,
                          textContent: record.textContent ?? "",
                          hasFile: !!record.storageKey || !!record.fileUrl,
                          fileName: record.fileName,
                      }
                    : undefined
            }
        />
    );
}
