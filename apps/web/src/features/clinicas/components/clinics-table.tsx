import { useTranslation } from "react-i18next";
import { Building2, DoorOpen, LogOut, Mail, Phone, MapPin, Pencil, Trash2, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { OfficeDoor } from "@/components/brand/office-objects";
import { DataTable, type DataTableColumn } from "@/components/data-table";
import { useSession } from "@/lib/auth-client";
import type { RouterOutputs } from "@/lib/trpc";

export type Clinic = RouterOutputs["clinic"]["list"][number];

interface ClinicsTableProps {
    clinics: Clinic[];
    isLoading?: boolean;
    onEdit: (clinic: Clinic) => void;
    onDelete: (id: string, name: string) => void;
    onLeave: (id: string, name: string) => void;
}

export function ClinicsTable({ clinics, isLoading, onEdit, onDelete, onLeave }: ClinicsTableProps) {
    const { t } = useTranslation("clinicas");
    const { data: session } = useSession();

    const columns: DataTableColumn<Clinic>[] = [
        {
            header: t("table.clinic"),
            className: "w-[25%]",
            render: (clinic) => (
                <div className="flex flex-col">
                    <span className="font-medium text-foreground block">
                        {clinic.name}
                    </span>
                    <span className="text-xs text-muted-foreground font-mono">
                        {clinic.cnpj}
                    </span>
                </div>
            ),
        },
        {
            header: t("table.contact"),
            className: "w-[23%]",
            render: (clinic) => (
                <div className="flex flex-col gap-0.5">
                    <span className="flex items-center gap-1.5 text-muted-foreground text-xs md:text-sm">
                        <Mail className="size-3.5 shrink-0" />
                        {clinic.email}
                    </span>
                    <span className="flex items-center gap-1.5 text-muted-foreground text-xs">
                        <Phone className="size-3.5 shrink-0" />
                        {clinic.phone}
                    </span>
                </div>
            ),
        },
        {
            header: t("table.location"),
            className: "w-[25%]",
            render: (clinic) => (
                <div className="flex flex-col gap-0.5 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1.5">
                        <MapPin className="size-3.5 shrink-0" />
                        {clinic.address}
                    </span>
                    <span className="font-medium text-foreground ml-5">{clinic.city}</span>
                </div>
            ),
        },
        {
            header: t("table.professionals"),
            className: "w-[15%]",
            render: (clinic) => (
                <div className="flex flex-col gap-1">
                    <span className="flex items-center gap-1.5 text-xs font-medium text-primary bg-primary/10 px-2 py-0.5 rounded-full w-fit">
                        <Users className="size-3.5 shrink-0" />
                        {t("table.professionalCount", { count: clinic.psychologists.length })}
                    </span>
                    <span className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
                        <DoorOpen className="size-3 shrink-0" />
                        {t("table.roomCount", { count: clinic.rooms.length })}
                    </span>
                    <p className="text-[10px] text-muted-foreground truncate max-w-[180px]">
                        {clinic.psychologists.map((p) => p.name).join(", ")}
                    </p>
                </div>
            ),
        },
        {
            header: "",
            className: "w-[12%] text-right",
            render: (clinic) => {
                const isOwner = clinic.createdById === session?.user?.id;
                if (!isOwner) {
                    return (
                        <div className="flex justify-end">
                            <Button
                                variant="ghost"
                                size="icon"
                                className="size-8 text-muted-foreground hover:text-destructive"
                                title={t("table.leave")}
                                onClick={(e) => {
                                    e.stopPropagation();
                                    onLeave(clinic.id, clinic.name);
                                }}
                            >
                                <LogOut className="size-3.5" />
                            </Button>
                        </div>
                    );
                }
                return (
                    <div className="flex justify-end items-center gap-1">
                        <Button
                            variant="ghost"
                            size="icon"
                            className="size-8"
                            title={t("table.edit")}
                            onClick={(e) => {
                                e.stopPropagation();
                                onEdit(clinic);
                            }}
                        >
                            <Pencil className="size-3.5 text-muted-foreground hover:text-foreground transition-colors" />
                        </Button>
                        <Button
                            variant="ghost"
                            size="icon"
                            className="size-8 text-destructive hover:text-destructive hover:bg-destructive/10"
                            title={t("table.delete")}
                            onClick={(e) => {
                                e.stopPropagation();
                                onDelete(clinic.id, clinic.name);
                            }}
                        >
                            <Trash2 className="size-3.5 transition-colors" />
                        </Button>
                    </div>
                );
            },
        },
    ];

    return (
        <DataTable
            data={clinics}
            isLoading={isLoading}
            columns={columns}
            searchPlaceholder={t("table.search")}
            searchFilter={(clinic, query) => {
                const term = query.toLowerCase();
                return (
                    clinic.name.toLowerCase().includes(term) ||
                    clinic.cnpj.includes(term) ||
                    clinic.city.toLowerCase().includes(term)
                );
            }}
            emptyState={{
                title: t("table.emptyTitle"),
                description: t("table.emptyDescription"),
                icon: Building2,
                art: <OfficeDoor className="h-32" />,
            }}
        />
    );
}
