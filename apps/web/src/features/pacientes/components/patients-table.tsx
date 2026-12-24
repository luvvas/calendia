import { useTranslation } from "react-i18next";
import { Mail, Phone, CreditCard, Calendar, MapPin, Pencil, Trash2, Users, Ellipsis } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Armchair } from "@/components/brand/office-objects";
import { DataTable, type DataTableColumn } from "@/components/data-table";
import { dateFormat } from "@/i18n/format";
import type { RouterOutputs } from "@/lib/trpc";

export type Patient = RouterOutputs["patient"]["list"][number];

const BIRTH_DATE_OPTIONS: Intl.DateTimeFormatOptions = {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: "UTC",
};

interface PatientsTableProps {
    patients: Patient[];
    isLoading?: boolean;
    onEdit: (patient: Patient) => void;
    onDelete: (id: string, name: string) => void;
    onOpen: (patient: Patient) => void;
}

export function PatientsTable({ patients, isLoading, onEdit, onDelete, onOpen }: PatientsTableProps) {
    const { t } = useTranslation("pacientes");
    const columns: DataTableColumn<Patient>[] = [
        {
            header: t("table.name"),
            className: "w-[25%]",
            render: (patient) => (
                <div className="flex flex-col gap-0.5">
                    <Link to={`/pacientes/${patient.id}`} className="font-medium text-foreground hover:underline">
                        {patient.nome}
                    </Link>
                    {patient.email && (
                        <span className="text-xs text-muted-foreground block md:hidden">
                            {patient.email}
                        </span>
                    )}
                    {patient.telefone && (
                        <span className="text-xs text-muted-foreground block md:hidden">
                            {patient.telefone}
                        </span>
                    )}
                </div>
            ),
        },
        {
            header: t("table.contact"),
            className: "hidden w-[25%] md:table-cell",
            render: (patient) => (
                <div className="flex flex-col gap-0.5">
                    {patient.email && (
                        <span className="flex items-center gap-1.5 text-muted-foreground text-xs md:text-sm">
                            <Mail className="size-3.5 shrink-0" />
                            {patient.email}
                        </span>
                    )}
                    {patient.telefone && (
                        <span className="flex items-center gap-1.5 text-muted-foreground text-xs">
                            <Phone className="size-3.5 shrink-0" />
                            {patient.telefone}
                        </span>
                    )}
                    {!patient.email && !patient.telefone && (
                        <span className="text-xs text-muted-foreground">—</span>
                    )}
                </div>
            ),
        },
        {
            header: t("table.cpf"),
            className: "hidden w-[14%] lg:table-cell",
            render: (patient) => (
                <span className="font-mono text-xs flex items-center gap-1.5 text-muted-foreground">
                    <CreditCard className="size-3.5" />
                    {patient.cpf || "—"}
                </span>
            ),
        },
        {
            header: t("table.birthDate"),
            className: "hidden w-[12%] lg:table-cell",
            render: (patient) => (
                <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Calendar className="size-3.5" />
                    {patient.dataNascimento ? dateFormat(BIRTH_DATE_OPTIONS).format(patient.dataNascimento) : "—"}
                </span>
            ),
        },
        {
            header: t("table.city"),
            className: "hidden w-[12%] lg:table-cell",
            render: (patient) => (
                <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <MapPin className="size-3.5" />
                    {patient.cidade || "—"}
                </span>
            ),
        },
        {
            header: "",
            className: "w-[12%] text-right",
            render: (patient) => (
                <div className="flex justify-end items-center gap-1">
                    <Button variant="outline" size="sm" className="hidden sm:inline-flex" onClick={() => onOpen(patient)}>
                        {t("table.open")}
                    </Button>
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" aria-label={t("table.moreActions", { name: patient.nome })}>
                                <Ellipsis className="size-4" />
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-auto">
                            <DropdownMenuItem onSelect={() => onEdit(patient)}>
                                <Pencil />
                                {t("table.edit")}
                            </DropdownMenuItem>
                            <DropdownMenuItem
                                variant="destructive"
                                onSelect={() => onDelete(patient.id, patient.nome ?? "")}
                            >
                                <Trash2 />
                                {t("actions.delete")}
                            </DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                </div>
            ),
        },
    ];

    return (
        <DataTable
            data={patients}
            isLoading={isLoading}
            onRowClick={onOpen}
            columns={columns}
            searchPlaceholder={t("table.search")}
            searchFilter={(patient, query) => {
                const term = query.toLowerCase();
                return (
                    patient.nome.toLowerCase().includes(term) ||
                    (patient.cpf ?? "").includes(term) ||
                    (patient.email ?? "").toLowerCase().includes(term)
                );
            }}
            emptyState={{
                title: t("table.emptyTitle"),
                description: t("table.emptyDescription"),
                icon: Users,
                art: <Armchair className="h-28" />,
            }}
        />
    );
}
