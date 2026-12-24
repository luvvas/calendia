import { useTranslation } from "react-i18next";
import { useDeferredValue, useState } from "react";
import { Search, type LucideIcon } from "lucide-react";
import { EmptyArt } from "@/components/brand/empty-art";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
    Table,
    TableHeader,
    TableBody,
    TableHead,
    TableRow,
    TableCell,
} from "@/components/ui/table";

export interface DataTableColumn<T> {
    header: string;
    className?: string;
    render: (item: T) => React.ReactNode;
}

const LOADING_ROWS = 5;

interface DataTableProps<T> {
    data: T[];
    isLoading?: boolean;
    columns: DataTableColumn<T>[];
    searchPlaceholder?: string;
    searchFilter: (item: T, query: string) => boolean;
    getRowKey?: (item: T) => string | number;
    onRowClick?: (item: T) => void;
    emptyState?: {
        title: string;
        description: string;
        icon?: LucideIcon;
        art?: React.ReactNode;
    };
}

export function DataTable<T extends { id: string | number }>({
    data,
    isLoading = false,
    columns,
    searchPlaceholder,
    searchFilter,
    getRowKey,
    onRowClick,
    emptyState,
}: DataTableProps<T>) {
    const { t } = useTranslation();
    const [searchQuery, setSearchQuery] = useState("");
    const deferredQuery = useDeferredValue(searchQuery);
    const isStale = searchQuery !== deferredQuery;

    const filteredData = data.filter((item) => searchFilter(item, deferredQuery));

    const isEmpty = data.length === 0;

    const handleRowClick = (event: React.MouseEvent<HTMLElement>, item: T) => {
        const target = event.target as HTMLElement;
        if (!event.currentTarget.contains(target) || target.closest("a, button")) return;
        if (window.getSelection()?.toString()) return;
        onRowClick?.(item);
    };

    return (
        <div className="space-y-4">
            <div className="relative w-full max-w-sm">
                <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                    placeholder={searchPlaceholder ?? t("table.search")}
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-9"
                />
            </div>

            <div className={`rounded-lg border bg-card overflow-hidden transition-opacity ${isStale ? "opacity-70" : ""}`}>
                {!isLoading && filteredData.length === 0 ? (
                    <div className="flex flex-col items-center justify-center p-12 text-center">
                        <EmptyArt
                            icon={(isEmpty && emptyState?.icon) || Search}
                            iconClassName="size-12 text-muted-foreground/50 mb-3"
                            art={isEmpty ? emptyState?.art : undefined}
                        />
                        <h3 className="font-semibold text-lg">{emptyState?.title || t("table.emptyTitle")}</h3>
                        <p className="text-sm text-muted-foreground mt-1 max-w-sm">
                            {emptyState?.description || t("table.emptyDescription")}
                        </p>
                    </div>
                ) : (
                    <Table>
                        <TableHeader>
                            <TableRow>
                                {columns.map((col, colIndex) => (
                                    <TableHead
                                        key={colIndex}
                                        className={col.className}
                                        style={{
                                            backgroundColor: "var(--table-header-bg, var(--table-header))",
                                            color: "var(--table-header-fg, var(--table-header-foreground))",
                                        }}
                                    >
                                        {col.header}
                                    </TableHead>
                                ))}
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {isLoading
                                ? Array.from({ length: LOADING_ROWS }, (_, rowIndex) => (
                                      <TableRow key={rowIndex}>
                                          {columns.map((col, colIndex) => (
                                              <TableCell key={colIndex} className={col.className}>
                                                  <Skeleton className="h-4 w-3/4" />
                                              </TableCell>
                                          ))}
                                      </TableRow>
                                  ))
                                : filteredData.map((item) => (
                                      <TableRow
                                          key={getRowKey ? getRowKey(item) : item.id}
                                          className={onRowClick && "cursor-pointer"}
                                          onClick={onRowClick && ((event) => handleRowClick(event, item))}
                                      >
                                          {columns.map((col, colIndex) => (
                                              <TableCell key={colIndex} className={col.className}>
                                                  {col.render(item)}
                                              </TableCell>
                                          ))}
                                      </TableRow>
                                  ))}
                        </TableBody>
                    </Table>
                )}
            </div>
        </div>
    );
}
