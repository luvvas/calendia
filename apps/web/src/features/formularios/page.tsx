import { useState } from "react";
import { ListChecks, Plus } from "lucide-react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { AppHeader } from "@/components/layout/app-header";
import { AppSheet } from "@/components/layout/app-sheet";
import { LoadError } from "@/components/load-error";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { trpc } from "@/lib/trpc";
import { NotFoundPage } from "@/pages/not-found";
import { FormEditor } from "./components/form-editor";
import { FormsTable } from "./components/forms-table";
import type { FormInput } from "./types";

type Editing = "new" | { id: string } | null;

export function FormulariosPage() {
    const { t } = useTranslation("formularios");
    const [editing, setEditing] = useState<Editing>(null);
    const [tab, setTab] = useState("ativos");
    const utils = trpc.useUtils();
    const editingId = editing && editing !== "new" ? editing.id : null;

    const { data, isPending, error, refetch } = trpc.form.list.useQuery();
    const current = trpc.form.getById.useQuery({ id: editingId ?? "" }, { enabled: !!editingId, gcTime: 0 });

    const onError = (err: { message: string }) => {
        toast.error(t("toast.error", { message: err.message }));
    };
    const createMutation = trpc.form.create.useMutation({
        onSuccess: () => {
            toast.success(t("toast.created"));
            utils.form.invalidate();
            setEditing(null);
        },
        onError,
    });
    const updateMutation = trpc.form.update.useMutation({
        onSuccess: () => {
            toast.success(t("toast.updated"));
            utils.form.invalidate();
            setEditing(null);
        },
        onError,
    });
    const duplicateMutation = trpc.form.duplicate.useMutation({
        onSuccess: () => {
            toast.success(t("toast.duplicated"));
            utils.form.invalidate();
            setTab("ativos");
        },
        onError,
    });
    const archiveMutation = trpc.form.setArchived.useMutation({
        onSuccess: (_result, { archived }) => {
            toast.success(archived ? t("toast.archived") : t("toast.unarchived"));
            utils.form.invalidate();
        },
        onError,
    });

    if (error?.data?.code === "FORBIDDEN") return <NotFoundPage />;

    const handleSave = (input: FormInput) => {
        if (editingId) updateMutation.mutate({ id: editingId, ...input });
        else createMutation.mutate(input);
    };
    const isSaving = createMutation.isPending || updateMutation.isPending;
    const close = () => setEditing(null);
    const forms = (data ?? []).filter((form) => !!form.archivedAt === (tab === "arquivados"));

    return (
        <>
            <AppHeader
                title={t("page.title")}
                description={t("page.description")}
                icon={ListChecks}
                isExperimental
                actions={
                    <Button size="sm" className="gap-1.5" onClick={() => setEditing("new")}>
                        <Plus className="size-4" />
                        {t("page.new")}
                    </Button>
                }
            />

            <div className="flex flex-1 flex-col gap-4 p-4 lg:p-6">
                {error && !data ? (
                    <LoadError onRetry={() => refetch()} />
                ) : (
                    <>
                        <Tabs value={tab} onValueChange={setTab}>
                            <TabsList className="grid w-full max-w-xs grid-cols-2">
                                <TabsTrigger value="ativos">{t("page.tabActive")}</TabsTrigger>
                                <TabsTrigger value="arquivados">{t("page.tabArchived")}</TabsTrigger>
                            </TabsList>
                        </Tabs>
                        <FormsTable
                            forms={forms}
                            isLoading={isPending}
                            isBusy={duplicateMutation.isPending || archiveMutation.isPending}
                            onEdit={({ id }) => setEditing({ id })}
                            onDuplicate={({ id }) => duplicateMutation.mutate({ id })}
                            onToggleArchived={({ id, archivedAt }) => archiveMutation.mutate({ id, archived: !archivedAt })}
                        />
                    </>
                )}
            </div>

            <AppSheet
                open={!!editing}
                onOpenChange={(open) => {
                    if (!open && !isSaving) close();
                }}
                title={editingId ? t("page.edit") : t("page.new")}
            >
                {editingId && !current.data ? (
                    current.isError ? (
                        <LoadError onRetry={() => current.refetch()} />
                    ) : (
                        <Skeleton className="mb-5 h-64 w-full" />
                    )
                ) : (
                    <FormEditor
                        key={editingId ?? "new"}
                        initialData={editingId ? current.data : undefined}
                        isSaving={isSaving}
                        onSave={handleSave}
                        onCancel={close}
                    />
                )}
            </AppSheet>
        </>
    );
}
