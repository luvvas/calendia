import { format } from "date-fns";
import { Archive, ArchiveRestore, Copy, ListChecks, Pencil } from "lucide-react";
import { useTranslation } from "react-i18next";
import { PaperFolder } from "@/components/brand/office-objects";
import { DataTable, type DataTableColumn } from "@/components/data-table";
import { Button } from "@/components/ui/button";
import type { FormListItem } from "../types";

interface FormsTableProps {
    forms: FormListItem[];
    isLoading: boolean;
    isBusy: boolean;
    onEdit: (form: FormListItem) => void;
    onDuplicate: (form: FormListItem) => void;
    onToggleArchived: (form: FormListItem) => void;
}

export function FormsTable({ forms, isLoading, isBusy, onEdit, onDuplicate, onToggleArchived }: FormsTableProps) {
    const { t } = useTranslation("formularios");
    const columns: DataTableColumn<FormListItem>[] = [
        {
            header: t("table.form"),
            className: "w-[50%]",
            render: (form) => <span className="font-medium text-foreground">{form.title}</span>,
        },
        {
            header: t("table.questions"),
            className: "w-[15%]",
            render: (form) => <span className="text-xs tabular-nums text-muted-foreground">{form.questionCount}</span>,
        },
        {
            header: t("table.updatedAt"),
            className: "w-[20%]",
            render: (form) => <span className="text-xs text-muted-foreground">{format(form.updatedAt, "dd/MM/yyyy")}</span>,
        },
        {
            header: "",
            className: "w-[15%] text-right",
            render: (form) => {
                const ArchiveIcon = form.archivedAt ? ArchiveRestore : Archive;
                return (
                    <div className="flex items-center justify-end gap-1">
                        {!form.archivedAt && (
                            <Button variant="ghost" size="icon" className="size-8" title={t("actions.edit")} onClick={() => onEdit(form)}>
                                <Pencil className="size-3.5 text-muted-foreground" />
                            </Button>
                        )}
                        <Button
                            variant="ghost"
                            size="icon"
                            className="size-8"
                            title={t("actions.duplicate")}
                            disabled={isBusy}
                            onClick={() => onDuplicate(form)}
                        >
                            <Copy className="size-3.5 text-muted-foreground" />
                        </Button>
                        <Button
                            variant="ghost"
                            size="icon"
                            className="size-8"
                            title={form.archivedAt ? t("actions.unarchive") : t("actions.archive")}
                            disabled={isBusy}
                            onClick={() => onToggleArchived(form)}
                        >
                            <ArchiveIcon className="size-3.5 text-muted-foreground" />
                        </Button>
                    </div>
                );
            },
        },
    ];

    return (
        <DataTable
            data={forms}
            isLoading={isLoading}
            columns={columns}
            searchPlaceholder={t("table.search")}
            searchFilter={(form, query) => form.title.toLowerCase().includes(query.toLowerCase())}
            emptyState={{
                title: t("table.emptyTitle"),
                description: t("table.emptyDescription"),
                icon: ListChecks,
                art: <PaperFolder className="h-28" />,
            }}
        />
    );
}
