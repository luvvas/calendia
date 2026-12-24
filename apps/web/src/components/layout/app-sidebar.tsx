import { useTranslation } from "react-i18next";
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
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
    SidebarSeparator,
    SidebarTrigger,
} from "@/components/ui/sidebar";
import { loadWith } from "@/i18n";
import { useSession } from "@/lib/auth-client";
import { useFeatureFlag, type FeatureFlagKey } from "@/lib/feature-flags";
import { closeProfile, openProfile, useOpenProfileTab } from "@/lib/profile-sheet";
import { signOutAndReset } from "@/lib/session";
import {
    Building2,
    CalendarDays,
    Home,
    DollarSign,
    FileText,
    ListChecks,
    LogOut,
    MessageSquareDot,
    Users,
    Loader2,
    type LucideIcon,
} from "lucide-react";
import { lazy, Suspense, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { preloadRoute } from "@/route-modules";
import { FeedbackDialog } from "./feedback-dialog";
import { SidebarResizeRail } from "./sidebar-resize-rail";

const ProfileForm = lazy(() => loadWith(["perfil", "auth"], () => import("./profile-form")).then((m) => ({ default: m.ProfileForm })));

const NAV_ITEMS = [
    {
        labelKey: "nav.home",
        url: "/inicio",
        icon: Home,
        ready: true,
    },
    {
        labelKey: "nav.appointments",
        url: "/agendamento",
        icon: CalendarDays,
        ready: true,
    },
    {
        labelKey: "nav.financial",
        url: "/financeiro",
        icon: DollarSign,
        ready: true,
    },
    {
        labelKey: "nav.documents",
        url: "/documentos",
        icon: FileText,
        ready: true,
    },
    {
        labelKey: "nav.forms",
        url: "/formularios",
        icon: ListChecks,
        ready: true,
        flag: "formularios",
    },
    {
        labelKey: "nav.patients",
        url: "/pacientes",
        icon: Users,
        ready: true,
    },
    {
        labelKey: "nav.clinics",
        url: "/clinicas",
        icon: Building2,
        ready: true,
    },
] as const satisfies { labelKey: string; url: string; icon: LucideIcon; ready: boolean; flag?: FeatureFlagKey }[];

export function AppSidebar() {
    const { t } = useTranslation();
    const location = useLocation();
    const navigate = useNavigate();
    const { data: session } = useSession();
    const formsEnabled = useFeatureFlag("formularios");
    const navItems = NAV_ITEMS.filter((item) => !("flag" in item) || formsEnabled);
    const profileTab = useOpenProfileTab();

    useEffect(() => closeProfile, []);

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
                        <SidebarGroupContent>
                            <SidebarMenu>
                                {navItems.map((item) => (
                                    <SidebarMenuItem key={item.url}>
                                        <SidebarMenuButton
                                            asChild
                                            isActive={location.pathname.startsWith(item.url)}
                                            tooltip={t(item.labelKey)}
                                            className="data-active:font-semibold data-active:[&_svg]:text-sidebar-primary"
                                        >
                                            <Link
                                                to={item.url}
                                                onMouseEnter={() => preloadRoute(item.url)}
                                                onFocus={() => preloadRoute(item.url)}
                                            >
                                                <item.icon />
                                                <span>{t(item.labelKey)}</span>
                                                {!item.ready && (
                                                    <span className="ml-auto rounded-md bg-sidebar-accent px-1.5 py-0.5 text-[10px] font-medium text-sidebar-foreground/70 group-data-[collapsible=icon]:hidden">
                                                        {t("nav.comingSoon")}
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
                                <SidebarMenuButton className="mb-2" tooltip={t("nav.feedback")}>
                                    <MessageSquareDot />
                                    <span>{t("nav.feedback")}</span>
                                </SidebarMenuButton>
                            </FeedbackDialog>
                        </SidebarMenuItem>
                        <SidebarMenuItem>
                            <div className="flex items-center w-full group-data-[collapsible=icon]:flex-col gap-1 p-0">
                                <SidebarMenuButton
                                    size="lg"
                                    tooltip={t("nav.profile")}
                                    onClick={() => openProfile()}
                                    className="flex-1"
                                >
                                    <Avatar className="size-8 shrink-0">
                                        <AvatarFallback className="bg-sidebar-accent text-sidebar-accent-foreground text-xs font-semibold">
                                            {userInitials}
                                        </AvatarFallback>
                                    </Avatar>
                                    <div className="grid flex-1 text-left text-sm leading-tight overflow-hidden">
                                        <span className="truncate font-semibold">{session?.user?.name || t("nav.userFallback")}</span>
                                        <span className="truncate text-xs text-sidebar-foreground/65">
                                            {session?.user?.email || t("nav.userLoading")}
                                        </span>
                                    </div>
                                </SidebarMenuButton>
                                <button
                                    type="button"
                                    onClick={handleLogout}
                                    title={t("nav.signOut")}
                                    aria-label={t("nav.signOut")}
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
                open={profileTab !== null}
                onOpenChange={(open) => !open && closeProfile()}
                title={t("nav.profile")}
            >
                <Suspense
                    fallback={
                        <div className="flex justify-center py-16">
                            <Loader2 className="size-6 animate-spin text-muted-foreground" />
                        </div>
                    }
                >
                    <ProfileForm
                        initialTab={profileTab ?? undefined}
                        onSuccess={closeProfile}
                        onCancel={closeProfile}
                    />
                </Suspense>
            </AppSheet>
        </>
    );
}
