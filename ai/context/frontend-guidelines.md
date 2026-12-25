# Frontend Guidelines

## Style And UX

- User-facing strings come from the catalogs in `apps/web/src/i18n/locales` (pt-BR, en,
  es). See `i18n.md`. Patient-facing text stays in Brazilian Portuguese.
- This is a clinical operations app, so favor dense, calm, scannable layouts.
- Use the existing layout system: `AppLayout`, `AppSidebar`, `AppHeader`, and
  `AppSheet`.
- Use lucide-react icons where icons are needed.
- Use existing shadcn/Radix UI primitives from `apps/web/src/components/ui/`.
- Create/edit forms open in `AppSheet`, which is a centered modal dialog (same look
  as "Enviar feedback"), not a side panel; the name was kept to avoid churn.
- `AppSheet` asks before closing (click outside, Esc or X) when a field inside it changed. Native fields and
  Radix selects/switches inside a `<form>` are detected; custom controls that set state without a DOM event
  call `useMarkSheetChanged()`. Areas that save on their own (clinic rooms, invites) carry `data-autosave`.
- `AppHeader` actions wrap below the title on narrow screens; check new buttons at 390px.
- Table rows that lead to a page use `onRowClick` in `DataTable` plus a real `Link` on the name; edit and
  delete go in the row's "Mais opções" menu.
- Show success/error feedback through Sonner toasts, matching nearby code.

## Design System (Calendia)

The product is **Calendia** (the repo and package names stay `psy-manager`). The
look is shadcn/ui with the default tokens replaced in `apps/web/src/index.css`.
Audience: mostly women psychologists, so the target is the calm, earthy look of a
psychologist's Instagram, professional and never childish.

- Palette "linho e sálvia" (the cozy take on "areia rosada e sálvia"): the keyword
  is **cozy**. Linen base (`--background` `#F8F2EB`), ivory cards and popovers
  (`#FFFCF8`, never pure white), cocoa ink `#3B2C24`, olive-leaning sage for accents
  (`--accent` with dark sage text), terracotta
  coral only for actions (`--primary` `#A95A45`, 4.8:1 with the ivory text), and
  honey (`--highlight` / `--highlight-foreground`, `bg-highlight
  text-highlight-foreground`) for highlights such as the landing eyebrow pill and
  stat icons. Dark mode is warm brown graphite, not neutral grey.
- Stat and quick-link icons use brand tints only: sage (`bg-accent
  text-accent-foreground`), coral (`bg-primary/10 text-primary`), taupe
  (`bg-secondary text-muted-foreground`) and honey (`bg-highlight`). Income/expense
  green and rose stay semantic.
- Rejected and not to bring back: Claude-like look (terracotta + yellow cream +
  serif display font, thin orange petals radiating), dark forest green as the main
  color (too corporate; terracotta bands are fine on the landing), saturated gradients, emojis, wavy dividers, all-pill
  buttons and pastel overload (read as childish).
- Logo colors stay: petal orange `#E07A1F`, light petal gold `#F4B860`, core brown
  `#6B3410`, leaf sage `#5E7D5A` (`brand-*` tokens, for brand art only).
- Sidebar: linen (`--sidebar`); hover and active item in darker linen
  (`--sidebar-accent`, never sage: green hover looked odd), active item bold with a
  terracotta icon (`text-sidebar-primary`), dark text. Text in the
  sidebar uses `text-sidebar-foreground/65`, never `text-muted-foreground` (users can
  pick a custom sidebar color in `lib/theme.ts`).
- Personalization (profile, "Aparência" tab): ready-made themes in
  `lib/theme-presets.ts` fill the four colors of `themeConfig` (header, sidebar,
  buttons, table header); there is no stored theme id, the selected one is recognized by
  its colors and anything else is "personalizado". Calendia is the empty config. The
  page background stays linen in every theme. `tests/theme.test.ts` checks contrast when
  a theme is added. `themeConfig.illustrations = false` sets `data-no-illustrations` on
  `<html>`; decorative objects inside the app must hide under it.
- Scenery inside the app reuses the landing objects, only where nobody is working:
  the welcome banner on Início (`welcome-banner.tsx`, the lamp lights up from 18h to
  6h), truly empty lists (`EmptyArt`, or `emptyState.art` in `DataTable`; a search with
  no match keeps the magnifier) and still calendulas at the bottom of the sidebar. No
  objects on the agenda with sessions, filled tables, clinical records or the video
  call. Objects follow the account theme through `--decor` (defaults to `--primary`);
  wrap each one in `data-slot="illustration"` with `in-data-[no-illustrations]:hidden`.
  Login and patient entry use `ScreenScenery`, always in `--brand-terracotta`.
- `DataTable` headers use `--table-header` / `--table-header-foreground` (white with
  muted text); the user's custom color (`--table-header-bg`) wins.
- Landing hero: light background, and a bed of calendulas (`components/brand/meadow.tsx`: full
  open blooms with three rings of wide petals, V5 side-view heads, buds and leaves, no
  grass, swaying slightly and still under `prefers-reduced-motion`) sitting right on top of the carousel card,
  stems growing from behind its top edge. No closing CTA section; the FAQ is the
  last block. Landing screenshots live in `apps/web/src/assets/screenshots/` (WebP,
  1920×909, captured from seeded, fictional data; the call uses illustrated video, never a
  real person); retake them when the UI changes. The login/register/reset screens (`AuthShell`) are
  the form centered on the light background, the logo at the top left and `ScreenScenery` at the bottom. A key phrase of each headline is in
  `text-primary`. No gradients or glows.
- Landing sections alternate full-bleed linen and terracotta (`--primary`) through
  `LandingSection` (`landing-section.tsx`, `tone="linen" | "coral"`), in the three
  tabs; the last section is linen because the footer is terracotta. Text placed
  directly on terracotta is solid `text-primary-foreground`, never translucent (4.8:1
  leaves no room); cards on it set `text-card-foreground`. The coral tone
  and the footer also override `--ring` with ivory, or keyboard focus would vanish.
- Landing scenery is a psychologist's office in flat SVG (`components/brand/office-objects.tsx`:
  armchair, lamps, plants, books and tea, frames, clock, calendar). Each section is the
  floor of the one above: `shelf` objects stand on the boundary in their own reserved
  row, and `left`/`right` objects hang in the side margins from 1360px up, so nothing
  sits behind text. Objects use `brand-*` tokens plus the `--decor*` variables set by
  the section tone, so they work on both colors and in dark mode.
- Watermarks use `CalendiaWatermark` (the logo's outer contour plus a soft fill and a
  subtle front-petal contour, built with SVG masks so overlapping petals don't show)
  with `text-brand-watermark opacity-20`–`30`. Opacity goes on the whole svg, never
  an alpha color (overlaps would get darker). Composition per area: one large
  anchor cropped at a corner, one medium cropped at the opposite side edge (head
  visible, never cut at the top), two or three small ones; all upright (±30°), with
  `strokeWidth` scaled down as the size goes up.
- The landing hero has an autoplay carousel of feature previews
  (`hero-carousel.tsx`, no controls, pauses on hover, stops under
  `prefers-reduced-motion`).
- Fonts are self-hosted with `@fontsource-variable` (CSP `font-src 'self'`; never
  link Google Fonts): Plus Jakarta Sans for all UI text; Quicksand (semibold) only
  for the "Calendia" wordmark via `--font-brand`. No serif.
- Status badges (emerald paid, rose cancelled, sky scheduled, amber pending, violet)
  are hardcoded Tailwind palette classes on purpose; keep them semantic.
- Logo: `CalendiaMark`, `CalendiaWatermark` and `CalendiaWordmark` in
  `apps/web/src/components/brand/calendia-mark.tsx` (version V5: seven wide petals);
  `apps/web/public/favicon.svg` is only the flower head with fixed colors (the stem
  vanishes at 16–32 px). `apple-touch-icon.png`, `favicon.ico` and `og-image.png` in `public/`
  come from the same drawing: change the logo, regenerate them all. Never redraw
  the flower inline. Full-page screens outside the app layout (patient call entry,
  route error) use `BrandScreen` (`components/brand/brand-screen.tsx`). Inside a `SidebarMenuButton` the `[&_svg]:size-4` rule shrinks
  every svg, so size the mark with an important class (`size-8!`).

## Feature Structure

Feature modules live under `apps/web/src/features/<feature>/`.

Common pattern:

```text
features/<feature>/
  page.tsx
  index.ts
  components/
```

Prefer extending existing feature folders before creating new global components.

Every page is code-split: add it to `apps/web/src/route-modules.ts` and use
`lazy: pages.<name>` in `router.tsx` (sidebar items also go in `preloadByPath`).
Heavy dialogs/sheets (zod forms, charts) are `React.lazy` inside `<Suspense>`.

Report errors with `logger.error`. Sentry loads after the page (`lib/monitoring.ts`); errors
before that wait in a queue. Never import `@sentry/react` outside `lib/monitoring-sdk.ts`,
or it goes back to the first download.
See the `react-best-practices` skill.

## Data Access

- Use the typed tRPC React client from `apps/web/src/lib/trpc.ts`.
- Use `trpc.<router>.<procedure>.useQuery` for reads.
- Use `trpc.<router>.<procedure>.useMutation` for writes.
- After mutations, `trpc.useUtils().<router>.invalidate()` — plus every other router
  whose screen shows the same data (e.g. financial → Início). `refetch()` only updates
  the local list.
- Types come from the API: `RouterOutputs` / `RouterInputs` in `lib/trpc.ts`. No
  hand-written `DBX` interfaces, no `any`, no `new Date(...)` (superjson sends Dates).
- `home.summary` mixes data from several routers, so it uses `staleTime: 0` and refetches
  every time the home screen opens, instead of being invalidated by each mutation.
- When a query fails and there is no data, show `LoadError`, never zeros or an empty state.
- Query defaults live in `lib/query-client.ts` (retry policy, 401 → /login); don't pass
  `retry: false` per screen. `queryClient` is a module singleton (logout clears it via
  `lib/session.ts`).
- Shared helpers: `formatCurrency` / `getErrorMessage` (`utils/format.ts`), CSV import
  via `components/csv-import/`, `DataTable` with `isLoading` and `id`-keyed rows.
- Browser storage keys are versioned and wrapped in try/catch: `psy:theme:v1` (last
  applied theme, applied in `main.tsx` before the first paint and cleared on logout),
  `psy:sidebar-width:v1`, `psy:locale:v1` (kept on logout), `agenda:only-mine:v1`, `agenda:card-hidden-fields:v1`
  (what the agenda cards leave out; it stores the hidden fields, so a new field starts visible), `agenda:series-ending-dismissed:v1`.
- No comments in source code (see `CLAUDE.md`).

## Auth

- Use `useSession`, `signIn`, `signUp`, and `signOut` from
  `apps/web/src/lib/auth-client.ts`.
- Protected routes are handled by `AuthGuard`.
- Public-only login behavior is handled by `PublicOnlyGuard`.

## Forms

- Existing auth forms use react-hook-form and Zod.
- Several feature forms use local controlled form state.
- When editing an existing form, follow the local pattern already present.
- Reuse input format helpers from `apps/web/src/utils/format.ts` for Brazilian
  documents and contact fields.

## Uploads

- Use `prepareUpload` tRPC mutations before uploading PDFs.
- Use `uploadFileToTarget` from `apps/web/src/utils/upload.ts`.
- Save metadata and `storageKey` only after upload succeeds.
- The API currently accepts only PDFs up to 10 MB.

## Current Screens

- `AgendamentoPage`: calendar views, stats, appointment CRUD, Google connect/sync.
- `PacientesPage`: patient table, create/edit/delete, navigation to details.
- `PatientDetailsPage`: clinical timeline grouped by month (`record-months.ts`), new clinical record. Each record is an
  `article` card with the day, category and status; `record-badges.tsx` holds the color and icon of each category and is
  shared by the list and the reader. "Assinar" is the only filled button in a card.
- `FinanceiroPage`: stats, charts, transaction CRUD, CSV import, monthly CSV export (`csv-export.ts`).
- `DocumentosPage`: generic PDF library, view/download/edit/delete.
- `FormulariosPage`: forms sent to the patient (flag `formularios`): list, archive, question editor. Sending and
  reading answers live in the patient page tab (`patient-forms.tsx`); the patient answers in `PublicFormPage` (`/formulario/:token`).
- Appointment form: patient, online/in person, status, date, time, place and weekly repeat stay visible; type, reminder,
  notes and external video link go in `MoreOptions`, whose closed state summarizes what is filled in.
- Início shows `FirstSteps` until every step is done or she hides it (kept per user in `localStorage`). `openProfile(tab)`
  (`lib/profile-sheet.ts`) opens the profile on that tab from any page.
- `ClinicasPage`: clinic CRUD and professional linking.
- `AuthPage`: login/register.

