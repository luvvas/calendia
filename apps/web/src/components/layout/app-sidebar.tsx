import { CalendiaMark, CalendiaWordmark } from "@/components/brand/calendia-mark";
import { Meadow } from "@/components/brand/meadow";
import { AppSheet } from "@/components/layout/app-sheet";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarGroup,
    SidebarGroupContent,
    SidebarGroupLabel,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
    SidebarSeparator,
    SidebarTrigger,
} from "@/components/ui/sidebar";
import { useSession } from "@/lib/auth-client";
import { signOutAndReset } from "@/lib/session";
import {
    Building2,
    CalendarDays,
    Home,
    DollarSign,
    FileText,
    LogOut,
    MessageSquareDot,
    Users,
    Loader2,
} from "lucide-react";
import { lazy, Suspense, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { preloadRoute } from "@/route-modules";
import { FeedbackDialog } from "./feedback-dialog";
import { SidebarResizeRail } from "./sidebar-resize-rail";

const ProfileForm = lazy(() => import("./profile-form").then((m) => ({ default: m.ProfileForm })));

const NAV_ITEMS = [
    {
        title: "Início",
        url: "/inicio",
        icon: Home,
        ready: true,
    },
    {
        title: "Agendamento",
        url: "/agendamento",
        icon: CalendarDays,
        ready: true,
    },
    {
        title: "Financeiro",
        url: "/financeiro",
        icon: DollarSign,
        ready: true,
    },
    {
        title: "Documentos",
        url: "/documentos",
        icon: FileText,
        ready: true,
    },
    {
        title: "Pacientes",
        url: "/pacientes",
        icon: Users,
        ready: true,
    },
    {
        title: "Clínicas",
        url: "/clinicas",
        icon: Building2,
        ready: true,
    },
];

export function AppSidebar() {
    const location = useLocation();
    const navigate = useNavigate();
    const { data: session } = useSession();
    const [isProfileOpen, setIsProfileOpen] = useState(false);

    const handleLogout = async () => {
        await signOutAndReset();
        navigate("/login");
    };

    const userInitials = session?.user?.name
        ?.split(" ")
        .map((n) => n[0])
        .slice(0, 2)
        .join("")
        .toUpperCase() || "PS";

    return (
        <>
            <Sidebar collapsible="icon" variant="sidebar">
                <SidebarHeader>
                    <div className="flex items-center justify-between px-1 group-data-[collapsible=icon]:justify-center">
                        <SidebarMenu className="group-data-[collapsible=icon]:hidden">
                            <SidebarMenuItem>
                                <SidebarMenuButton size="lg" asChild tooltip="Calendia">
                                    <Link to="/">
                                        <CalendiaMark className="size-8!" />
                                        <div className="grid flex-1 text-left leading-tight">
                                            <CalendiaWordmark className="truncate text-lg" />
                                        </div>
                                    </Link>
                                </SidebarMenuButton>
                            </SidebarMenuItem>
                        </SidebarMenu>
                        <SidebarTrigger className="group-data-[collapsible=icon]:size-8" />
                    </div>
                </SidebarHeader>

                <SidebarSeparator />

                <SidebarContent>
                    <SidebarGroup>
                        <SidebarGroupLabel>Módulos</SidebarGroupLabel>
                        <SidebarGroupContent>
                            <SidebarMenu>
                                {NAV_ITEMS.map((item) => (
                                    <SidebarMenuItem key={item.title}>
                                        <SidebarMenuButton
                                            asChild
                                            isActive={location.pathname.startsWith(item.url)}
                                            tooltip={item.title}
                                            className="data-active:font-semibold data-active:[&_svg]:text-sidebar-primary"
                                        >
                                            <Link
                                                to={item.url}
                                                onMouseEnter={() => preloadRoute(item.url)}
                                                onFocus={() => preloadRoute(item.url)}
                                            >
                                                <item.icon />
                                                <span>{item.title}</span>
                                                {!item.ready && (
                                                    <span className="ml-auto rounded-md bg-sidebar-accent px-1.5 py-0.5 text-[10px] font-medium text-sidebar-foreground/70 group-data-[collapsible=icon]:hidden">
                                                        Em breve
                                                    </span>
                                                )}
                                            </Link>
                                        </SidebarMenuButton>
                                    </SidebarMenuItem>
                                ))}
                            </SidebarMenu>
                        </SidebarGroupContent>
                    </SidebarGroup>
                    <div
                        aria-hidden="true"
                        data-slot="illustration"
                        className="mt-auto overflow-hidden px-3 pt-6 opacity-70 group-data-[collapsible=icon]:hidden in-data-[no-illustrations]:hidden [@media(max-height:719px)]:hidden"
                    >
                        <Meadow still className="mx-auto block h-auto w-full max-w-60" />
                    </div>
                </SidebarContent>

                <SidebarSeparator className="mt-0" />

                <SidebarFooter>
                    <SidebarMenu>
                        <SidebarMenuItem>
                            <FeedbackDialog>
                                <SidebarMenuButton className="mb-2" tooltip="Enviar feedback">
                                    <MessageSquareDot />
                                    <span>Enviar feedback</span>
                                </SidebarMenuButton>
                            </FeedbackDialog>
                        </SidebarMenuItem>
                        <SidebarMenuItem>
                            <div className="flex items-center w-full group-data-[collapsible=icon]:flex-col gap-1 p-0">
                                <SidebarMenuButton
                                    size="lg"
                                    tooltip="Meu Perfil"
                                    onClick={() => setIsProfileOpen(true)}
                                    className="flex-1"
                                >
                                    <Avatar className="size-8 shrink-0">
                                        <AvatarFallback className="bg-sidebar-accent text-sidebar-accent-foreground text-xs font-semibold">
                                            {userInitials}
                                        </AvatarFallback>
                                    </Avatar>
                                    <div className="grid flex-1 text-left text-sm leading-tight overflow-hidden">
                                        <span className="truncate font-semibold">{session?.user?.name || "Psicólogo"}</span>
                                        <span className="truncate text-xs text-sidebar-foreground/65">
                                            {session?.user?.email || "Carregando..."}
                                        </span>
                                    </div>
                                </SidebarMenuButton>
                                <button
                                    type="button"
                                    onClick={handleLogout}
                                    title="Sair"
                                    aria-label="Sair"
                                    className="flex size-9 shrink-0 items-center justify-center rounded-md text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50"
                                >
                                    <LogOut className="size-4" />
                                </button>
                            </div>
                        </SidebarMenuItem>
                    </SidebarMenu>
                </SidebarFooter>

                <SidebarResizeRail />
            </Sidebar>

            <AppSheet
                open={isProfileOpen}
                onOpenChange={setIsProfileOpen}
                title="Meu Perfil"
            >
                <Suspense
                    fallback={
                        <div className="flex justify-center py-16">
                            <Loader2 className="size-6 animate-spin text-muted-foreground" />
                        </div>
                    }
                >
                    <ProfileForm
                        onSuccess={() => setIsProfileOpen(false)}
                        onCancel={() => setIsProfileOpen(false)}
                    />
                </Suspense>
            </AppSheet>
        </>
    );
}
