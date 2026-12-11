# GNOME Desktop Portfolio

An interactive developer portfolio modeled after the modern **GNOME Desktop Environment** and **Libadwaita** design language, built with React, TypeScript, Tailwind CSS v4, Framer Motion, and Supabase, and deployed to GitHub Pages.

- **Live Demo:** https://dnobstr.github.io/portfolio/
- **Current Milestone:** Phase 2.0.5 — Admin Panel CMS (Phase 2 Complete)

---

## Current State (As It Is Today)

The site runs an interactive **GNOME 47+ Desktop Shell** ([`src/components/shell/DesktopShell.tsx`](src/components/shell/DesktopShell.tsx)) rendered over the configured wallpaper (or local default SVG wallpaper), powered by the Phase 2.0.1 core context stack, Phase 2.0.2 shell chrome and Libadwaita window manager, Phase 2.0.3 full session lifecycle and 5-theme desktop telemetry widget, Phase 2.0.4 built-in public visitor applications, and the Phase 2.0.5 **Admin Panel CMS**.

### Implemented Today

- **Admin Panel CMS** ([`AdminApp.tsx`](src/components/apps/AdminApp.tsx), [`src/components/apps/admin/`](src/components/apps/admin/), [`src/lib/adminCms.ts`](src/lib/adminCms.ts), [`src/lib/adminApi.ts`](src/lib/adminApi.ts))
  - **Projects CRUD & Markdown Editor** ([`ProjectsSection.tsx`](src/components/apps/admin/ProjectsSection.tsx)): Create, edit, search, reorder (`sort_order`), toggle `Featured`, delete with inline confirmation, seed starter projects on an empty database, upload thumbnails or inline case-study images to `portfolio-media`, import `.md` files, and preview GFM Markdown in `Write / Preview / Split` modes.
  - **Branding, Media & Resume Uploads** ([`BrandingMediaSection.tsx`](src/components/apps/admin/BrandingMediaSection.tsx), [`MediaUploadField.tsx`](src/components/apps/admin/MediaUploadField.tsx)): Drag-and-drop uploads (25 MB limit + strict MIME validation) for Desktop Wallpaper, Plymouth Boot Logo, Screensaver (`image` / `gif` / `video` with automatic type inference and live sleep preview), and Resume / CV PDF with best-effort cleanup of replaced files in `portfolio-media`.
  - **Profile & `readme.txt` Editor** ([`ProfileReadmeSection.tsx`](src/components/apps/admin/ProfileReadmeSection.tsx)): Edit profile avatar, display name, headline, bio, deduplicated Core Tech Stack chips, validated social/contact links, and the first-visit `readme.txt` guide with live Markdown preview and instant OS-wide sync.
  - **Admin Credentials & Security** ([`CredentialsSection.tsx`](src/components/apps/admin/CredentialsSection.tsx)): Displays verified UUID-anchored RLS session metadata (`public.app_admins`), allows safe email and password updates via `supabase.auth.updateUser` without breaking admin privileges, and automatically closes the Admin window on sign-out.

- **Built-In Public Desktop Applications** ([`src/components/apps/`](src/components/apps/), [`src/lib/projectsCatalog.ts`](src/lib/projectsCatalog.ts), [`src/lib/textDocument.ts`](src/lib/textDocument.ts))
  - **First-Visit Welcome Flow**: Automatically opens **Text Editor (`readme.txt`)** once per browser session upon landing on the desktop (`sessionStorage`), skipped if another window is already active.
  - **Projects** ([`ProjectsApp.tsx`](src/components/apps/ProjectsApp.tsx)): GNOME Software-style category sidebar (`All`, `Featured`, and dynamic category facets with counts, collapsing via CSS `@container` queries on narrow/mobile windows), live search, multi-category card gallery, and a full-pane GFM Markdown case study reader ([`MarkdownRenderer.tsx`](src/components/apps/MarkdownRenderer.tsx)) with reading-time estimates, external project links, `win.payload.projectId` deep-linking, and Previous/Next navigation.
  - **User (About Me)** ([`AboutApp.tsx`](src/components/apps/AboutApp.tsx)): Libadwaita Preferences-style profile hero (avatar with automatic initials fallback, bio, and quick cross-app launch buttons to `Projects` and `Documents`), Core Tech Stack badges, and Contact & Links action rows with sanitized external links and one-click email copy.
  - **Documents** ([`DocumentsApp.tsx`](src/components/apps/DocumentsApp.tsx)): GNOME Document Viewer (Papers/Evince style) dedicated Resume / CV PDF viewer using native browser PDF embedding with Open-in-New-Tab and Download toolbar controls, a touch-friendly mobile card fallback, and an `AdwStatusPage` empty state when no resume PDF is configured yet.
  - **Text Editor (`readme.txt`)** ([`TextEditorApp.tsx`](src/components/apps/TextEditorApp.tsx)): Dual-mode GNOME Text Editor opening in formatted Markdown **Preview** by default (with desktop quick-launch chips) and a segmented `Preview / Source` toggle for authentic line-numbered monospace text inspection, word-wrap toggle, Copy action, and a live read-only status bar (`UTF-8`, lines, words, characters).
  - **Settings** ([`SettingsApp.tsx`](src/components/apps/SettingsApp.tsx)): Authentic 4-panel GNOME Settings split view (`Appearance`, `Desktop Widget`, `Session & Power`, `About`) with Light/Dark desktop preview cards, all 7 official GNOME accent swatches, Animations switch, 5-theme visual widget gallery, session/admin triggers, live Supabase data refresh, and Reset Preferences to Defaults.

- **Full GNOME Session Lifecycle** ([`src/components/session/`](src/components/session/), [`src/components/shell/SessionOverlay.tsx`](src/components/shell/SessionOverlay.tsx), [`src/lib/sessionLifecycle.ts`](src/lib/sessionLifecycle.ts))
  - **Systemd-Style Plymouth Boot Splash** ([`BootSplash.tsx`](src/components/session/BootSplash.tsx)): Displays the configurable `boot_logo_url` (with automatic fallback to `public/defaults/default-boot-logo.svg`), spinner, and rolling `[ OK ]` systemd startup lines (~2.8s paced sequence, shortened when animations are disabled), skippable immediately via click or `Space` / `Enter` / `Escape`. Runs on first visit (`sessionStorage`) and after **Power On**.
  - **2-Step GDM Lockscreen** ([`GdmLockscreen.tsx`](src/components/session/GdmLockscreen.tsx)): Authentic GNOME Shield curtain (blurred wallpaper, tabular-nums clock/date, click/swipe-up/`Space`/`Enter` to raise) transitioning into a Guest / Administrator user switcher. **Admin Login** bypasses the shield straight to email/password authentication via `AuthContext.signInAsAdmin` (`public.is_admin()` RPC) and opens the Admin Panel window on success.
  - **Fullscreen Media Screensaver** ([`Screensaver.tsx`](src/components/session/Screensaver.tsx)): Supports configured `image`, `gif`, or muted looping `video` (`mp4`/`webm`) via `site_config.screensaver_url` with graceful media-error fallback to a dark ambient gradient and gently drifting OLED-safe clock. Wakes smoothly to the desktop on click, keydown, or deliberate pointer movement (> 24px) after a 600ms grace period.
  - **2-Stage Systemd Shutdown Sequence** ([`ShutdownScreen.tsx`](src/components/session/ShutdownScreen.tsx)): Closes all open desktop windows (`closeAll()`), streams `[ OK ] Stopped ...` service lines (~1.4s, bypassed when animations are off), and settles into a powered-off screen with one-click **Power On** recovery back through the boot splash.
- **5-Theme Real-Telemetry Desktop System Widget** ([`DesktopSystemWidget.tsx`](src/components/shell/DesktopSystemWidget.tsx), [`useDesktopTelemetry.ts`](src/hooks/useDesktopTelemetry.ts), [`widgetTelemetry.ts`](src/lib/widgetTelemetry.ts))
  - Pinned top-right directly over the wallpaper layer (`z-[5]`, behind open windows, hidden on mobile `< 768px`), powered strictly by live browser and portfolio telemetry (clock, ticking session uptime, viewport resolution/DPR, online/Supabase sync status, open-app and visible-window ratios, featured project count, CPU threads, and active appearance).
  - Supports all 5 `WIDGET_THEMES` (`adwaita`, `kde-glass`, `terminal`, `conky`, `nordic`) with hover quick-controls to cycle theme or hide, plus visibility toggle and theme selector pills in Quick Settings and the Settings preview.
- **GNOME 47+ Desktop Shell Chrome** ([`src/components/shell/`](src/components/shell/))
  - **Top Bar** ([`TopBar.tsx`](src/components/shell/TopBar.tsx)): Fixed 32px panel with **Activities** toggle, active application indicator, live clock ([`useClock.ts`](src/hooks/useClock.ts)) opening the **Calendar & Status Popover** ([`CalendarPopover.tsx`](src/components/shell/CalendarPopover.tsx)) with 6-week month navigation and live Supabase sync status, and right-side **Quick Settings Popover** ([`QuickSettingsPopover.tsx`](src/components/shell/QuickSettingsPopover.tsx)) with Dark/Light style toggle, Animations toggle, all 7 GNOME accent swatches, Desktop Widget visibility & 5-theme selector, Settings shortcut, Admin Login / Sign Out trigger, and Lock / Sleep / Power controls.
  - **Floating Bottom Dock** ([`Dock.tsx`](src/components/shell/Dock.tsx)): Centered frosted-glass launcher (`.shell-dock`) with hover tooltips, running/focused indicator dots, conditional Admin Panel icon when authenticated, and Dash-to-Dock open/focus/minimize/restore behavior.
  - **Activities Overview** ([`ActivitiesOverview.tsx`](src/components/shell/ActivitiesOverview.tsx)): Fullscreen blurred workspace overview with auto-focused app search (`Enter` to launch, `Escape` to dismiss), open window preview cards with quick close controls, and filtered app launcher grid.
- **Libadwaita Window Manager & Genie Minimize/Restore** ([`src/components/window/`](src/components/window/), [`src/lib/windowLayout.ts`](src/lib/windowLayout.ts), [`src/lib/genieGeometry.ts`](src/lib/genieGeometry.ts), [`src/hooks/useGenieTransition.ts`](src/hooks/useGenieTransition.ts))
  - Multi-window workspace with cascading initial placement, viewport clamping, focused vs. unfocused headerbars and elevation shadows, z-index focus stacking, pointer-captured headerbar dragging, double-click maximize/restore, and 8-way edge/corner resizing.
  - **400ms Cubic-Bezier Genie Minimize & Reverse-Restore:** De Casteljau cubic-bezier funnel deformation (`ease-in-out` over 400ms) keeping the top edge pinned during the initial bottom-corner pinch and smoothly tapering windows into (and back out of) their exact Floating Bottom Dock icon coordinates — supporting mid-flight reversal and reduced-motion bypass.
  - **Responsive Mobile Mode (`< 768px`):** Uses [`useMediaQuery.ts`](src/hooks/useMediaQuery.ts) to automatically fill the workspace between Top Bar and Dock with drag/resize disabled.
  - **Application Router** ([`AppContent.tsx`](src/components/apps/AppContent.tsx)): Routes all 5 public visitor applications and the authenticated Admin Panel CMS inside `@container`-responsive Libadwaita windows.
- **Core Context Stack & Persistent Preferences** ([`src/context/`](src/context/))
  - [`ThemeContext.tsx`](src/context/ThemeContext.tsx): Dark/Light mode, 7 GNOME accents, animations toggle, and 5 widget themes (`adwaita`, `kde-glass`, `terminal`, `conky`, `nordic`) persisted in `localStorage`.
  - [`PortfolioDataContext.tsx`](src/context/PortfolioDataContext.tsx): Live Supabase `site_config` & `projects` reads with automatic fallback to `public/defaults/`.
  - [`AuthContext.tsx`](src/context/AuthContext.tsx): Admin authentication via `signInWithPassword` verified against the `public.is_admin()` RPC.
  - [`SessionContext.tsx`](src/context/SessionContext.tsx) & [`WindowManagerContext.tsx`](src/context/WindowManagerContext.tsx): Full session lifecycle and window state reducers.
- **Adwaita / GNOME 47+ Design System** ([`src/index.css`](src/index.css), [`src/lib/adwaita.ts`](src/lib/adwaita.ts))
  - Live **Dark** and **Light** theme switching via `data-theme`, all 7 official GNOME accent palettes via `data-accent`, bundled `@fontsource/inter` and `@fontsource/jetbrains-mono` typography, Libadwaita & Shell surface classes (`.adw-window`, `.adw-surface`, `.adw-input`, `.shell-popover`, `.shell-dock`), and overlay-style scrollbars.
- **PostgreSQL Schema, Storage & UUID-Based RLS** ([`supabase/migrations/001_initial_schema.sql`](supabase/migrations/001_initial_schema.sql), [`supabase/SETUP_CHECKLIST.md`](supabase/SETUP_CHECKLIST.md))
  - Tables: `public.projects`, singleton `public.site_config` (`id = 1`), and `public.app_admins`.
  - Security model: public read-only access for visitors; write access (`INSERT`/`UPDATE`/`DELETE`) locked strictly to `auth.uid()` membership in `public.app_admins` via `public.is_admin()` — never tied to email strings, so changing the admin login email never breaks permissions.
  - Storage: `portfolio-media` bucket (25 MB limit, public-read / admin-write) supporting images, GIFs, MP4/WebM videos, PDFs, and Markdown files.
- **Tested Pure Utilities & CI/CD** ([`src/lib/__tests__/`](src/lib/__tests__/))
  - 78 Vitest unit tests across 9 suites covering URL sanitization, upload MIME/size validation, clock formatting (`format.test.ts`), window placement/clamping/8-way resize (`windowLayout.test.ts`), 6-week calendar grids (`calendar.test.ts`), cubic-bezier Genie funnel geometry (`genieGeometry.test.ts`), boot/shutdown timelines and screensaver wake resolution (`sessionLifecycle.test.ts`), desktop widget telemetry formatting/meters (`widgetTelemetry.test.ts`), project category facets/search/reading time (`projectsCatalog.test.ts`), document stats/profile/PDF helpers (`textDocument.test.ts`), and Admin CMS storage paths, draft validation, reordering, and credential guards (`adminCms.test.ts`).
  - Automated PR checks ([`.github/workflows/pull-request.yml`](.github/workflows/pull-request.yml)) and GitHub Pages deployment ([`.github/workflows/deploy.yml`](.github/workflows/deploy.yml)) with Vite vendor chunking and SPA `404.html` fallback.

---

## Roadmap (What's Next)

All Phase 2 milestones — desktop shell chrome, window manager, full session lifecycle, 5-theme desktop system widget, 5 public visitor applications, Admin Panel CMS, core contexts, and backend schema — are complete and verified. Next up is **Phase 3** (final polish, end-to-end verification, accessibility/performance tuning, and production launch).

### Session Lifecycle

Defined in [`src/types/session.ts`](src/types/session.ts):

| State | Current Status | Experience |
| :--- | :--- | :--- |
| `booting` | **Implemented** | Systemd-style Plymouth boot splash displaying configurable `boot_logo_url`, rolling `[ OK ]` service lines, and click/key skip. |
| `desktop` | **Implemented** | Interactive multi-window workspace with Top Bar, Dock, Activities, 5-theme Desktop System Widget, and Genie window manager. |
| `locked` | **Implemented** | 2-step GDM lockscreen with swipe/click/key Shield curtain and Guest / Admin user switching (`signInWithPassword` + `is_admin()` RPC). |
| `sleeping` | **Implemented** | Fullscreen screensaver supporting images, GIFs, or looping MP4/WebM videos (`screensaver_url`) with ambient drifting clock fallback and deliberate pointer-move wake. |
| `shutdown` | **Implemented** | 2-stage systemd graceful shutdown sequence that closes open windows before settling on a powered-off screen with one-click **Power On** recovery. |

### Built-In Desktop Applications

Defined in [`APP_REGISTRY`](src/lib/adwaita.ts) and routed via [`AppContent.tsx`](src/components/apps/AppContent.tsx):

| App | Current Status | Functionality |
| :--- | :--- | :--- |
| **Projects** | **Implemented** | GNOME Software-style category sidebar, live search, featured badges, and full-pane GFM Markdown case studies with Prev/Next navigation. |
| **User (About Me)** | **Implemented** | Profile hero with avatar/initials fallback, bio, core tech stack badges, cross-app shortcuts, and social/contact rows with one-click email copy. |
| **Documents** | **Implemented** | Papers/Evince-style native Resume / CV PDF viewer with Open/Download toolbar actions, mobile fallback card, and Libadwaita empty state. |
| **Text Editor (`readme.txt`)** | **Implemented** | Dual-mode welcome guide (`Preview` default / line-numbered monospace `Source`), word-wrap, copy, quick launch strip, and read-only stats bar. |
| **Settings** | **Implemented** | 4-panel GNOME Settings split view (`Appearance`, `Desktop Widget`, `Session & Power`, `About`) with live previews, data refresh, and reset to defaults. |
| **Admin Panel** *(Admin-only)* | **Implemented** | In-OS CMS unlocked via Admin login to manage projects, upload media to `portfolio-media`, customize wallpaper/boot logo/screensaver/profile/`readme.txt`, and update admin credentials safely under UUID-based RLS. |

### Architecture Overview

```mermaid
flowchart LR
  Visitor["Visitor / Admin Browser"] --> Pages["GitHub Pages (Static Vite SPA)"]
  Pages -->|"Public SELECT"| PG["Supabase PostgreSQL (projects, site_config)"]
  Pages -->|"Public Media"| Storage["Supabase Storage (portfolio-media)"]
  Pages -->|"Admin signInWithPassword"| Auth["Supabase Auth"]
  Auth -->|"JWT auth.uid()"| RLS["RLS: public.is_admin() via app_admins"]
  RLS -->|"Admin INSERT / UPDATE / DELETE"| PG
  RLS -->|"Admin Uploads"| Storage
```

---

## Tech Stack

- **Frontend:** React 19, TypeScript 5.8, Vite 6
- **Styling & UI:** Tailwind CSS v4 (`@tailwindcss/typography`), Libadwaita CSS tokens, Lucide React, Inter & JetBrains Mono (`@fontsource`)
- **Motion & Content:** Framer Motion, De Casteljau SVG/rAF Genie transitions, `react-markdown`, `remark-gfm`
- **Backend & CMS:** Supabase (`@supabase/supabase-js` — PostgreSQL, Row Level Security, Auth, Storage)
- **Testing & Deployment:** Vitest, GitHub Actions → GitHub Pages
