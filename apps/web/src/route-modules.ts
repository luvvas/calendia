import { loadWith } from "@/i18n";

export const pages = {
    auth: () => loadWith(["auth"], () => import("@/features/auth/page")).then((m) => ({ Component: m.AuthPage })),
    resetPassword: () => loadWith(["auth"], () => import("@/features/auth/reset-password-page")).then((m) => ({ Component: m.ResetPasswordPage })),
    emailChanged: () => loadWith(["auth"], () => import("@/features/auth/email-changed-page")).then((m) => ({ Component: m.EmailChangedPage })),
    join: () => loadWith(["consulta"], () => import("@/features/consulta/join-page")).then((m) => ({ Component: m.JoinPage })),
    psychologistCall: () => loadWith(["consulta"], () => import("@/features/consulta/psychologist-page")).then((m) => ({ Component: m.PsychologistPage })),
    inicio: () => loadWith(["inicio", "agendamento"], () => import("@/features/inicio/page")).then((m) => ({ Component: m.InicioPage })),
    agendamento: () => loadWith(["agendamento"], () => import("@/features/agendamento/page")).then((m) => ({ Component: m.AgendamentoPage })),
    googleCallback: () => import("@/pages/google-callback").then((m) => ({ Component: m.GoogleCallbackPage })),
    pacientes: () => loadWith(["pacientes"], () => import("@/features/pacientes/page")).then((m) => ({ Component: m.PacientesPage })),
    pacienteDetalhes: () => loadWith(["pacientes", "financeiro", "documentos", "formularios"], () => import("@/features/pacientes/page-detalhes")).then((m) => ({ Component: m.PatientDetailsPage })),
    clinicas: () => loadWith(["clinicas"], () => import("@/features/clinicas/page")).then((m) => ({ Component: m.ClinicasPage })),
    financeiro: () => loadWith(["financeiro"], () => import("@/features/financeiro/page")).then((m) => ({ Component: m.FinanceiroPage })),
    documentos: () => loadWith(["documentos"], () => import("@/features/documentos/page")).then((m) => ({ Component: m.DocumentosPage })),
    documentoDetalhes: () => loadWith(["documentos"], () => import("@/features/documentos/page-detalhes")).then((m) => ({ Component: m.DocumentoDetailsPage })),
    formularios: () => loadWith(["formularios"], () => import("@/features/formularios/page")).then((m) => ({ Component: m.FormulariosPage })),
    formularioPublico: () => import("@/features/formularios/public-page").then((m) => ({ Component: m.PublicFormPage })),
    landing: () => loadWith(["landing"], () => import("@/pages/landing")).then((m) => ({ Component: m.LandingGuard })),
    privacidade: () => loadWith(["landing"], () => import("@/pages/privacy-policy")).then((m) => ({ Component: m.PrivacyPolicyPage })),
    termos: () => loadWith(["landing"], () => import("@/pages/terms-of-use")).then((m) => ({ Component: m.TermsOfUsePage })),
};

const preloadByPath: Record<string, () => Promise<unknown>> = {
    "/inicio": pages.inicio,
    "/agendamento": pages.agendamento,
    "/pacientes": pages.pacientes,
    "/clinicas": pages.clinicas,
    "/financeiro": pages.financeiro,
    "/documentos": pages.documentos,
    "/formularios": pages.formularios,
};

export function preloadRoute(path: string) {
    void preloadByPath[path]?.();
}
