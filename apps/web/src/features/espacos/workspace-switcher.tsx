import { Building2, ChevronsUpDown, Plus } from "lucide-react";
import { Link } from "react-router-dom";
import { CalendiaMark } from "@/components/brand/calendia-mark";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuRadioGroup,
    DropdownMenuRadioItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem, useSidebar } from "@/components/ui/sidebar";
import { ALL_SPACES, OWN_SPACE } from "./workspace";
import { useWorkspace } from "./use-workspace";

export function WorkspaceSwitcher() {
    const { active, label, ownLabel, clinics, hasClinics, isLoading, setActive } = useWorkspace();
    const { setOpenMobile } = useSidebar();
    const name = isLoading ? "" : label;

    const handleChange = (space: string) => {
        setActive(space);
        setOpenMobile(false);
    };

    return (
        <SidebarMenu className="min-w-0">
            <SidebarMenuItem>
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <SidebarMenuButton size="lg" tooltip={name} aria-label={`Espaço de trabalho: ${name}`}>
                            <CalendiaMark className="size-8!" />
                            <span className="line-clamp-2! min-w-0 flex-1 text-sm leading-tight font-semibold whitespace-normal! group-data-[collapsible=icon]:hidden" title={name}>
                                {name}
                            </span>
                            <ChevronsUpDown className="size-4 text-sidebar-foreground/60 group-data-[collapsible=icon]:hidden" />
                        </SidebarMenuButton>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent className="w-64">
                        {hasClinics && (
                            <>
                                <DropdownMenuRadioGroup value={active} onValueChange={handleChange}>
                                    <DropdownMenuRadioItem value={ALL_SPACES}>Todos os espaços</DropdownMenuRadioItem>
                                    <DropdownMenuRadioItem value={OWN_SPACE}>{ownLabel}</DropdownMenuRadioItem>
                                    {clinics.map((clinic) => (
                                        <DropdownMenuRadioItem key={clinic.id} value={clinic.id}>
                                            {clinic.name}
                                        </DropdownMenuRadioItem>
                                    ))}
                                </DropdownMenuRadioGroup>
                                <DropdownMenuSeparator />
                            </>
                        )}
                        <DropdownMenuItem asChild>
                            <Link to="/clinicas" onClick={() => setOpenMobile(false)}>
                                {hasClinics ? <Building2 /> : <Plus />}
                                {hasClinics ? "Gerenciar clínicas" : "Cadastrar clínica"}
                            </Link>
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
            </SidebarMenuItem>
        </SidebarMenu>
    );
}
