import { useTranslation } from "react-i18next";
import { lazy, Suspense, useState, useRef } from "react";
import { useSearchParams } from "react-router-dom";
import { DollarSign, Plus, UploadCloud, ArrowRight, Loader2 } from "lucide-react";
import { AppHeader } from "@/components/layout/app-header";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { StatsCards } from "./components/stats-cards";
import { RecentTransactions } from "./components/recent-transactions";
import { DateRangePicker } from "./components/date-range-picker";
import { ExportButton } from "./components/export-button";
import { TransactionForm } from "./components/transaction-form";
import { TransactionsTable } from "./components/transactions-table";
import { mapCsvRowsToTransactions, transactionCsvFields } from "./csv-import";
import { CsvColumnMapper } from "@/components/csv-import/csv-column-mapper";
import { useCsvImport } from "@/components/csv-import/use-csv-import";
import { AppSheet } from "@/components/layout/app-sheet";
import { trpc } from "@/lib/trpc";
import { logger } from "@/lib/logger";
import { toast } from "sonner";
import { startOfMonth, endOfMonth } from "date-fns";
import type { DateRange } from "react-day-picker";
import { getErrorMessage } from "@/utils/format";
import type { Transaction, TransactionInput } from "./types";
import { useFeatureFlag } from "@/lib/feature-flags";
import { Skeleton } from "@/components/ui/skeleton";

const IncomeChart = lazy(() => import("./components/income-chart").then((m) => ({ default: m.IncomeChart })));
const CategoryPieChart = lazy(() =>
    import("./components/category-pie-chart").then((m) => ({ default: m.CategoryPieChart }))
);
const ReceivablesTab = lazy(() =>
    import("./components/receivables-tab").then((m) => ({ default: m.ReceivablesTab }))
);

export function FinanceiroPage() {
    const { t } = useTranslation("financeiro");
    const [dateRange, setDateRange] = useState<DateRange | undefined>(() => ({
        from: startOfMonth(new Date()),
        to: endOfMonth(new Date()),
    }));
    const [queryRange, setQueryRange] = useState(() => ({
        startDate: startOfMonth(new Date()) as Date | undefined,
        endDate: endOfMonth(new Date()) as Date | undefined,
    }));
    const handleDateRangeChange = (range: DateRange | undefined) => {
        setDateRange(range);
        if (!range) setQueryRange({ startDate: undefined, endDate: undefined });
        else if (range.from && range.to) setQueryRange({ startDate: range.from, endDate: range.to });
    };
    const [isSheetOpen, setIsSheetOpen] = useState(false);
    const [selectedTx, setSelectedTx] = useState<Transaction | null>(null);
    const [searchParams] = useSearchParams();
    const [activeTab, setActiveTab] = useState(() => (searchParams.get("aba") === "receber" ? "receber" : "resumo"));
    const paymentsEnabled = useFeatureFlag("pagamentos");
    const currentTab = activeTab === "receber" && !paymentsEnabled ? "resumo" : activeTab;

    const csvFields = transactionCsvFields();
    const csv = useCsvImport(csvFields);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const utils = trpc.useUtils();
    const { data: txList, isPending: isLoadingTransactions } = trpc.financial.list.useQuery(queryRange, {
        placeholderData: (previous) => previous,
    });

    const createMutation = trpc.financial.create.useMutation({
        onSuccess: () => {
            toast.success(t("toasts.created"));
            utils.financial.invalidate();
            closeSheet();
        },
        onError: (err) => toast.error(t("toasts.createError", { message: err.message })),
    });

    const updateMutation = trpc.financial.update.useMutation({
        onSuccess: () => {
            toast.success(t("toasts.updated"));
            utils.financial.invalidate();
            closeSheet();
        },
        onError: (err) => toast.error(t("toasts.updateError", { message: err.message })),
    });

    const deleteMutation = trpc.financial.delete.useMutation({
        onSuccess: () => {
            toast.success(t("toasts.deleted"));
            utils.financial.invalidate();
        },
        onError: (err) => toast.error(t("toasts.deleteError", { message: err.message })),
    });

    const createManyMutation = trpc.financial.createMany.useMutation({
        onSuccess: () => {
            toast.success(t("toasts.imported"));
            handleImportComplete();
        },
        onError: (err) => {
            toast.error(t("toasts.importError", { message: err.message }));
        },
    });
    const isImporting = createManyMutation.isPending;

    const openSheet = (tx?: Transaction) => {
        setSelectedTx(tx || null);
        setIsSheetOpen(true);
    };

    const closeSheet = () => {
        setIsSheetOpen(false);
        setSelectedTx(null);
    };

    const handleSave = async (data: TransactionInput) => {
        if (selectedTx) {
            await updateMutation.mutateAsync({ id: selectedTx.id, ...data });
        } else {
            await createMutation.mutateAsync(data);
        }
    };

    const handleDelete = (id: string, description: string) => {
        if (window.confirm(t("page.confirmDelete", { description }))) {
            deleteMutation.mutate({ id });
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
        let payload;
        try {
            payload = mapCsvRowsToTransactions(csv.csvData.rows, csv.mappings);
        } catch (err) {
            logger.error("Erro ao importar transações", err);
            toast.error(t("toasts.importError", { message: getErrorMessage(err, t("toasts.checkFile")) }));
            return;
        }
        createManyMutation.mutate(payload);
    };

    const handleImportComplete = () => {
        csv.reset();
        utils.financial.invalidate();
        setActiveTab("resumo");
    };

    const allTransactions = txList ?? [];
    const incomes: Transaction[] = [];
    const expenses: Transaction[] = [];
    for (const tx of allTransactions) {
        if (tx.type === "income") incomes.push(tx);
        else if (tx.type === "expense") expenses.push(tx);
    }
    const defaultType = currentTab === "despesas" ? "expense" : "income";

    return (
        <>
            <AppHeader
                title={t("page.title")}
                description={t("page.description")}
                icon={DollarSign}
                actions={
                    <div className="flex flex-wrap items-center gap-2">
                        <DateRangePicker date={dateRange} setDate={handleDateRangeChange} />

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
                            {t("page.importCsv")}
                        </Button>

                        <ExportButton />

                        <Button
                            size="sm"
                            onClick={() => openSheet()}
                            className="gap-1.5"
                        >
                            <Plus className="size-4" />
                            {t("page.newTransaction")}
                        </Button>
                    </div>
                }
            />

            <div className="flex flex-1 flex-col gap-4 p-4 lg:p-6">
                {currentTab !== "receber" && (
                    <StatsCards transactions={allTransactions} isLoading={isLoadingTransactions} />
                )}

                <Tabs
                    value={currentTab}
                    onValueChange={setActiveTab}
                    className="flex flex-col flex-1 space-y-4 mt-2"
                >
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                        <TabsList
                            className={`w-full ${paymentsEnabled ? "flex justify-start overflow-x-auto sm:grid sm:max-w-2xl sm:grid-cols-5" : "grid max-w-xl grid-cols-4"}`}
                        >
                            <TabsTrigger value="resumo">{t("tabs.summary")}</TabsTrigger>
                            <TabsTrigger value="receitas">{t("tabs.income")}</TabsTrigger>
                            <TabsTrigger value="despesas">{t("tabs.expenses")}</TabsTrigger>
                            {paymentsEnabled && <TabsTrigger value="receber">{t("tabs.receivables")}</TabsTrigger>}
                            <TabsTrigger value="importacao" className="relative">
                                {t("tabs.import")}
                                {csv.csvData && (
                                    <span className="absolute top-1 right-1 size-2 bg-primary rounded-full animate-pulse" />
                                )}
                            </TabsTrigger>
                        </TabsList>

                        {currentTab === "importacao" && csv.csvData && (
                            <div className="flex items-center gap-2 animate-in fade-in slide-in-from-right-4">
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={csv.reset}
                                    disabled={isImporting}
                                >
                                    {t("page.cancel")}
                                </Button>
                                <Button
                                    size="sm"
                                    className="gap-1.5 shadow-sm min-w-[120px]"
                                    disabled={!csv.isMappingComplete || isImporting}
                                    onClick={handleConfirmImport}
                                >
                                    {isImporting ? (
                                        <Loader2 className="size-3.5 animate-spin" />
                                    ) : (
                                        t("page.importProgress", {
                                            mapped: csv.mappedRequiredCount,
                                            required: csv.requiredCount,
                                        })
                                    )}
                                    {!isImporting && <ArrowRight className="size-3.5" />}
                                </Button>
                            </div>
                        )}
                    </div>

                    <TabsContent value="resumo" className="space-y-4 outline-none">
                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                            <div className="lg:col-span-2">
                                <Suspense fallback={<Skeleton className="h-97.5 w-full rounded-xl" />}>
                                    <IncomeChart transactions={allTransactions} />
                                </Suspense>
                            </div>
                            <div className="lg:col-span-1">
                                <Suspense fallback={<Skeleton className="h-97.5 w-full rounded-xl" />}>
                                    <CategoryPieChart transactions={allTransactions} />
                                </Suspense>
                            </div>
                        </div>

                        <RecentTransactions transactions={allTransactions} />
                    </TabsContent>

                    <TabsContent value="receitas" className="space-y-4 outline-none">
                        <TransactionsTable
                            isLoading={isLoadingTransactions}
                            data={incomes}
                            type="income"
                            onEdit={openSheet}
                            onDelete={handleDelete}
                        />
                    </TabsContent>

                    <TabsContent value="despesas" className="space-y-4 outline-none">
                        <TransactionsTable
                            isLoading={isLoadingTransactions}
                            data={expenses}
                            type="expense"
                            onEdit={openSheet}
                            onDelete={handleDelete}
                        />
                    </TabsContent>

                    {paymentsEnabled && (
                        <TabsContent value="receber" className="space-y-4 outline-none">
                            {currentTab === "receber" && (
                                <Suspense fallback={<Skeleton className="h-64 w-full" />}>
                                    <ReceivablesTab />
                                </Suspense>
                            )}
                        </TabsContent>
                    )}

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
                onOpenChange={(open) => !open && closeSheet()}
                title={selectedTx ? t("page.editTransaction") : t("page.newTransaction")}
            >
                {isSheetOpen && (
                    <TransactionForm
                        initialData={selectedTx}
                        defaultType={defaultType}
                        onSave={handleSave}
                        onCancel={closeSheet}
                    />
                )}
            </AppSheet>
        </>
    );
}
