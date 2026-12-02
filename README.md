# GNOME Desktop Portfolio

An interactive developer portfolio modeled after the modern **GNOME Desktop Environment** and **Libadwaita** design language, built with React, TypeScript, Tailwind CSS v4, Framer Motion, and Supabase, and deployed to GitHub Pages.

- **Live Demo:** https://dnobstr.github.io/portfolio/
- **Current Milestone:** Phase 2.0.2 — GNOME Shell Chrome, Window Manager & Genie Transitions (active development)

---

## Current State (As It Is Today)

The site runs an interactive **GNOME 47+ Desktop Shell** (`src/components/shell/DesktopShell.tsx`) rendered over the configured wallpaper (or local default SVG wallpaper), powered by the Phase 2.0.1 core context stack and the Phase 2.0.2 shell chrome and Libadwaita window manager. Each dock application currently opens a live context-backed Libadwaita preview window while the full individual app views and session screens are built in upcoming phases.

### Implemented Today

- **GNOME 47+ Desktop Shell Chrome** ([`src/components/shell/`](src/components/shell/))
  - **Top Bar** ([`TopBar.tsx`](src/components/shell/TopBar.tsx)): Fixed 32px panel with **Activities** toggle, active application indicator, live clock ([`useClock.ts`](src/hooks/useClock.ts)) opening the **Calendar & Status Popover** ([`CalendarPopover.tsx`](src/components/shell/CalendarPopover.tsx)) with 6-week month navigation and live Supabase sync status, and right-side **Quick Settings Popover** ([`QuickSettingsPopover.tsx`](src/components/shell/QuickSettingsPopover.tsx)) with Dark/Light style toggle, Animations toggle, all 7 GNOME accent swatches, Settings shortcut, Admin Login / Sign Out trigger, and Lock / Sleep / Power controls.
  - **Floating Bottom Dock** ([`Dock.tsx`](src/components/shell/Dock.tsx)): Centered frosted-glass launcher (`.shell-dock`) with hover tooltips, running/focused indicator dots, conditional Admin Panel icon when authenticated, and Dash-to-Dock open/focus/minimize/restore behavior.
  - **Activities Overview** ([`ActivitiesOverview.tsx`](src/components/shell/ActivitiesOverview.tsx)): Fullscreen blurred workspace overview with auto-focused app search (`Enter` to launch, `Escape` to dismiss), open window preview cards with quick close controls, and filtered app launcher grid.
  - **Session Overlays** ([`SessionOverlay.tsx`](src/components/shell/SessionOverlay.tsx)): Lightweight GNOME-styled placeholder overlays for `locked`, `sleeping` (click or keydown to wake), and `shutdown` (**Power On** recovery) states.
- **Libadwaita Window Manager & Genie Minimize/Restore** ([`src/components/window/`](src/components/window/), [`src/lib/windowLayout.ts`](src/lib/windowLayout.ts), [`src/lib/genieGeometry.ts`](src/lib/genieGeometry.ts), [`src/hooks/useGenieTransition.ts`](src/hooks/useGenieTransition.ts))
  - Multi-window workspace with cascading initial placement, viewport clamping, focused vs. unfocused headerbars and elevation shadows, z-index focus stacking, pointer-captured headerbar dragging, double-click maximize/restore, and 8-way edge/corner resizing.
  - **400ms Cubic-Bezier Genie Minimize & Reverse-Restore:** De Casteljau cubic-bezier funnel deformation (`ease-in-out` over 400ms) keeping the top edge pinned during the initial bottom-corner pinch and smoothly tapering windows into (and back out of) their exact Floating Bottom Dock icon coordinates — supporting mid-flight reversal and reduced-motion bypass.
  - **Responsive Mobile Mode (`< 768px`):** Uses [`useMediaQuery.ts`](src/hooks/useMediaQuery.ts) to automatically fill the workspace between Top Bar and Dock with drag/resize disabled.
  - **Live Context-Backed App Previews** ([`AppPlaceholder.tsx`](src/components/window/AppPlaceholder.tsx)): Renders live `site_config`, `projects`, theme, and auth state inside every app window as placeholders for upcoming full application views.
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
  - 27 Vitest unit tests covering URL sanitization, upload MIME/size validation, clock formatting (`format.test.ts`), window placement/clamping/8-way resize (`windowLayout.test.ts`), 6-week calendar grids (`calendar.test.ts`), and cubic-bezier Genie funnel geometry (`genieGeometry.test.ts`).
  - Automated PR checks ([`.github/workflows/pull-request.yml`](.github/workflows/pull-request.yml)) and GitHub Pages deployment ([`.github/workflows/deploy.yml`](.github/workflows/deploy.yml)) with Vite vendor chunking and SPA `404.html` fallback.

---

## Roadmap (What's Next)

The desktop shell chrome, window manager, contexts, and backend schema are in place; upcoming phases will complete the full OS experience and built-in applications.

### Session Lifecycle

Defined in [`src/types/session.ts`](src/types/session.ts):

| State | Current Status | Planned Experience |
| :--- | :--- | :--- |
| `booting` | Auto-completed on load | Plymouth-style boot splash screen displaying configurable `boot_logo_url`. |
| `desktop` | **Implemented** | Interactive multi-window workspace with Top Bar, Dock, Activities, and Genie window manager. |
| `locked` | Placeholder overlay | Full GDM-style lockscreen with clock/date and **Guest** / **Admin** user switching (`signInWithPassword`). |
| `sleeping` | Placeholder overlay | Fullscreen screensaver supporting static images, GIFs, or looping MP4/WebM videos (`screensaver_url`). |
| `shutdown` | Placeholder overlay | Graceful power-off sequence with one-click power-on recovery. |

### Desktop Widgets

- Render the floating desktop system widget honoring all 5 `WIDGET_THEMES` already configured in [`ThemeContext.tsx`](src/context/ThemeContext.tsx) (`adwaita`, `kde-glass`, `terminal`, `conky`, `nordic`).

### Built-In Desktop Applications

Defined in [`APP_REGISTRY`](src/lib/adwaita.ts) (currently rendering live context previews via [`AppPlaceholder.tsx`](src/components/window/AppPlaceholder.tsx)):

| App | Planned Functionality |
| :--- | :--- |
| **Projects** | Browse featured work, filter by category, and read full GitHub-Flavored Markdown case studies. |
| **User (About Me)** | Profile bio, avatar, tech stack badges, and social/contact links. |
| **Documents** | Resume / CV PDF viewer and download. |
| **Text Editor (`readme.txt`)** | Read-only welcome notes and desktop guide backed by `site_config.readme_content`. |
| **Settings** | Full appearance, accent colors, widget theme, animation toggle, and session controls. |
| **Admin Panel** *(Admin-only)* | In-OS CMS unlocked via Admin login to manage projects, upload media to `portfolio-media`, customize wallpaper/boot logo/screensaver/profile/`readme.txt`, and update admin credentials safely under UUID-based RLS. |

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
