import { useTranslation } from "react-i18next";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PaperFolder } from "@/components/brand/office-objects";
import { DataTable, type DataTableColumn } from "@/components/data-table";
import type { RouterOutputs } from "@/lib/trpc";
import { format } from "date-fns";
import type { ParseKeys } from "i18next";
import { dateFnsLocale } from "@/i18n/date-fns-locale";
import { Download, ExternalLink, FileText, Pencil, Trash2 } from "lucide-react";

export type GenericDocument = RouterOutputs["document"]["list"][number];

interface GenericDocumentsTableProps {
    documents: GenericDocument[];
    patientNames: Map<string, string>;
    isLoading?: boolean;
    onOpen: (doc: GenericDocument) => void;
    onDownload: (doc: GenericDocument) => void;
    onEdit: (doc: GenericDocument) => void;
    onDelete: (id: string, title: string) => void;
}

const TYPE_LABEL_KEYS: Record<string, Extract<ParseKeys<"documentos">, `types.${string}`>> = {
    template: "types.template",
    contrato: "types.contract",
    materiais: "types.material",
    formulario: "types.form",
    outro: "types.other",
};

export function GenericDocumentsTable({ documents, patientNames, isLoading, onOpen, onDownload, onEdit, onDelete }: GenericDocumentsTableProps) {
    const { t } = useTranslation("documentos");
    const columns: DataTableColumn<GenericDocument>[] = [
        {
            header: t("table.document"),
            className: "w-[46%]",
            render: (doc) => (
                <div className="flex items-center gap-3 py-1">
                    <div className="rounded-lg bg-secondary p-2 text-secondary-foreground">
                        <FileText className="size-4" />
                    </div>
                    <div className="flex min-w-0 flex-col">
                        <span className="truncate font-medium text-foreground">{doc.title}</span>
                        {doc.patientId && patientNames.has(doc.patientId) && (
                            <span className="truncate text-xs text-muted-foreground">{patientNames.get(doc.patientId)}</span>
                        )}
                        {doc.isTemplate && (
                            <Badge
                                variant="outline"
                                className="mt-1 h-4 border-sky-200 bg-sky-50 px-1.5 py-0 text-[10px] font-semibold uppercase tracking-wider text-sky-700 dark:border-sky-900 dark:bg-sky-950/30 dark:text-sky-300"
                            >
                                {t("table.templateBadge")}
                            </Badge>
                        )}
                    </div>
                </div>
            ),
        },
        {
            header: t("table.category"),
            className: "w-[20%]",
            render: (doc) => {
                const labelKey = TYPE_LABEL_KEYS[doc.type];
                return (
                    <Badge variant="secondary" className="font-medium">
                        {labelKey ? t(labelKey) : doc.type}
                    </Badge>
                );
            },
        },
        {
            header: t("table.updatedAt"),
            className: "w-[22%]",
            render: (doc) => (
                <span className="text-xs text-muted-foreground">
                    {format(doc.updatedAt, t("table.updatedAtPattern"), { locale: dateFnsLocale() })}
                </span>
            ),
        },
        {
            header: "",
            className: "w-[12%] text-right",
            render: (doc) => {
                const { hasFile } = doc;
                return (
                    <div className="flex items-center justify-end gap-1">
                        <Button
                            variant="ghost"
                            size="icon"
                            className="size-8"
                            title={t("actions.edit")}
                            onClick={(e) => {
                                e.stopPropagation();
                                onEdit(doc);
                            }}
                        >
                            <Pencil className="size-3.5 text-muted-foreground transition-colors hover:text-foreground" />
                        </Button>
                        <Button
                            variant="ghost"
                            size="icon"
                            className="size-8"
                            title={t("actions.open")}
                            onClick={(e) => {
                                e.stopPropagation();
                                onOpen(doc);
                            }}
                        >
                            <ExternalLink className="size-3.5 text-muted-foreground transition-colors hover:text-foreground" />
                        </Button>
                        <Button
                            variant="ghost"
                            size="icon"
                            className="size-8"
                            title={t("actions.downloadPdf")}
                            disabled={!hasFile}
                            onClick={(e) => {
                                e.stopPropagation();
                                onDownload(doc);
                            }}
                        >
                            <Download className="size-3.5 text-muted-foreground transition-colors hover:text-foreground" />
                        </Button>
                        <Button
                            variant="ghost"
                            size="icon"
                            className="size-8 text-destructive hover:bg-destructive/10 hover:text-destructive"
                            title={t("actions.delete")}
                            onClick={(e) => {
                                e.stopPropagation();
                                onDelete(doc.id, doc.title);
                            }}
                        >
                            <Trash2 className="size-3.5" />
                        </Button>
                    </div>
                );
            },
        },
    ];

    return (
        <DataTable
            data={documents}
            isLoading={isLoading}
            columns={columns}
            searchPlaceholder={t("table.search")}
            searchFilter={(doc, q) => doc.title.toLowerCase().includes(q.toLowerCase())}
            emptyState={{
                title: t("table.emptyTitle"),
                description: t("table.emptyDescription"),
                icon: FileText,
                art: <PaperFolder className="h-28" />,
            }}
        />
    );
}
