import { useTranslation } from "react-i18next";
import { AppHeader } from "@/components/layout/app-header";
import { AppSheet } from "@/components/layout/app-sheet";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { logger } from "@/lib/logger";
import { trpc } from "@/lib/trpc";
import { uploadFileToTarget } from "@/utils/upload";
import { safeUrl } from "@/utils/safe-url";
import { Files, Plus } from "lucide-react";
import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { GenericDocumentForm, type GenericDocumentFormValues } from "./components/generic-document-form";
import { GenericDocumentsTable, type GenericDocument } from "./components/generic-documents-table";

type DocumentTab = "todos" | "documentos" | "modelos";

function isDocumentTab(value: string): value is DocumentTab {
    return value === "todos" || value === "documentos" || value === "modelos";
}

export function DocumentosPage() {
    const { t } = useTranslation("documentos");
    const navigate = useNavigate();
    const [isSheetOpen, setSheetOpen] = useState(false);
    const [editingDoc, setEditingDoc] = useState<GenericDocument | null>(null);
    const [activeTab, setActiveTab] = useState<DocumentTab>("todos");
    const utils = trpc.useUtils();

    const { data: allDocuments, isPending: isLoadingDocs } = trpc.document.list.useQuery({});
    const { data: patients } = trpc.patient.list.useQuery();
    const patientNames = useMemo(() => new Map((patients ?? []).map((p) => [p.id, p.nome ?? ""])), [patients]);

    const prepareUploadMutation = trpc.document.prepareUpload.useMutation();

    const createMutation = trpc.document.create.useMutation({
        onSuccess: () => {
            toast.success(t("toast.created"));
            utils.document.list.invalidate();
            setSheetOpen(false);
        },
        onError: (err) => {
            toast.error(t("toast.createError", { message: err.message }));
        },
    });

    const updateMutation = trpc.document.update.useMutation({
        onSuccess: () => {
            toast.success(t("toast.updated"));
            utils.document.invalidate();
            setSheetOpen(false);
            setEditingDoc(null);
        },
        onError: (err) => {
            toast.error(t("toast.updateError", { message: err.message }));
        },
    });

    const deleteMutation = trpc.document.delete.useMutation({
        onSuccess: () => {
            toast.success(t("toast.deleted"));
            utils.document.invalidate();
        },
        onError: (err) => {
            toast.error(t("toast.deleteError", { message: err.message }));
        },
    });

    const documentsByTab = useMemo(() => {
        const documentos: GenericDocument[] = [];
        const modelos: GenericDocument[] = [];
        for (const doc of allDocuments ?? []) {
            if (doc.isTemplate) modelos.push(doc);
            else documentos.push(doc);
        }
        return { todos: allDocuments ?? [], documentos, modelos };
    }, [allDocuments]);

    const handleSave = async (data: GenericDocumentFormValues) => {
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
                    content: undefined,
                };
            })()
            : {};

        if (editingDoc) {
            await updateMutation.mutateAsync({
                id: editingDoc.id,
                ...metadata,
                ...uploadMetadata,
            });
        } else {
            await createMutation.mutateAsync({
                ...metadata,
                ...uploadMetadata,
            });
        }
    };

    const handleDelete = (id: string, title: string) => {
        if (window.confirm(t("list.deleteConfirm", { title }))) {
            deleteMutation.mutate({ id });
        }
    };

    const handleDownload = async (doc: GenericDocument) => {
        try {
            const data = await utils.document.getDownloadUrl.fetch({ id: doc.id });
            const url = safeUrl(data?.url, { allowPdfDataUrl: true });
            if (!url) {
                toast.error(t("toast.noFile"));
                return;
            }

            const link = document.createElement("a");
            link.href = url;
            link.download = `${doc.title}.pdf`;
            link.click();
        } catch (error) {
            logger.error("Erro ao baixar documento", error);
            toast.error(error instanceof Error ? t("toast.downloadError", { message: error.message }) : t("toast.downloadRetry"));
        }
    };

    const openEdit = (doc: GenericDocument) => {
        setEditingDoc(doc);
        setSheetOpen(true);
    };

    return (
        <>
            <AppHeader
                title={t("list.title")}
                description={t("list.description")}
                icon={Files}
                actions={
                    <div className="flex items-center gap-2">
                        <Button
                            size="sm"
                            onClick={() => {
                                setEditingDoc(null);
                                setSheetOpen(true);
                            }}
                            className="gap-1.5"
                        >
                            <Plus className="size-4" />
                            {t("list.new")}
                        </Button>
                    </div>
                }
            />

            <div className="flex flex-1 flex-col gap-4 p-4 lg:p-6">
                <Tabs
                    value={activeTab}
                    onValueChange={(value) => {
                        if (isDocumentTab(value)) setActiveTab(value);
                    }}
                >
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                        <TabsList className="grid w-full max-w-xs grid-cols-3">
                            <TabsTrigger value="todos">{t("list.tabAll")}</TabsTrigger>
                            <TabsTrigger value="documentos">{t("list.tabDocuments")}</TabsTrigger>
                            <TabsTrigger value="modelos">{t("list.tabTemplates")}</TabsTrigger>
                        </TabsList>
                    </div>
                </Tabs>

                <GenericDocumentsTable
                    isLoading={isLoadingDocs}
                    documents={documentsByTab[activeTab]}
                    patientNames={patientNames}
                    onOpen={(doc) => navigate(`/documentos/${doc.id}`)}
                    onDownload={handleDownload}
                    onEdit={openEdit}
                    onDelete={handleDelete}
                />
            </div>

            <AppSheet
                open={isSheetOpen}
                onOpenChange={(open) => {
                    setSheetOpen(open);
                    if (!open) setEditingDoc(null);
                }}
                title={editingDoc ? t("list.edit") : t("list.new")}
            >
                <GenericDocumentForm
                    key={editingDoc ? editingDoc.id : "new"}
                    onSave={handleSave}
                    onCancel={() => {
                        setSheetOpen(false);
                        setEditingDoc(null);
                    }}
                    initialData={
                        editingDoc
                            ? {
                                title: editingDoc.title,
                                type: editingDoc.type,
                                isTemplate: editingDoc.isTemplate,
                                patientId: editingDoc.patientId,
                            }
                            : undefined
                    }
                />
            </AppSheet>
        </>
    );
}
