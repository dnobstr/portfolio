import type { Project, SiteConfig } from '../types/database';

const BASE = import.meta.env.BASE_URL || '/';

export const DEFAULT_WALLPAPER_URL = `${BASE}defaults/default-wallpaper.svg`;
export const DEFAULT_BOOT_LOGO_URL = `${BASE}defaults/default-boot-logo.svg`;

export const DEFAULT_SITE_CONFIG: SiteConfig = {
  id: 1,
  wallpaper_url: DEFAULT_WALLPAPER_URL,
  boot_logo_url: DEFAULT_BOOT_LOGO_URL,
  screensaver_url: null,
  screensaver_type: 'image',
  readme_content: `# Welcome to My GNOME Desktop Portfolio

Feel free to explore this interactive desktop environment:

- **Projects**: Browse featured work and read full Markdown case studies.
- **User (About Me)**: Learn about my background, stack, and social links.
- **Documents**: View or download my Resume / CV.
- **Settings**: Customize light/dark style, accent colors, and animations.
- **Top Bar**: Try **Activities**, the live **Calendar**, **Sleep** screensaver, or the **GDM Lockscreen** (Admin login is available via Switch User).
`,
  profile_name: 'Portfolio Owner',
  profile_title: '4th Year Informatio Technology Student & Web Developer',
  profile_bio:
    'Designing web systems and thoughtful user interfaces.',
  profile_avatar_url: null,
  tech_stack: [
    'React',
    'TypeScript',
    'Tailwind CSS',
    'Framer Motion',
    'PostgreSQL',
    'Supabase',
  ],
  social_links: {
    github: 'https://github.com/dnobstr',
    linkedin: '',
    email: '',
  },
  resume_url: null,
  resume_filename: 'Resume.pdf',
  updated_at: new Date().toISOString(),
};

export const DEFAULT_PROJECTS: Project[] = [
  {
    id: 'demo-gnome-shell',
    title: 'Adwaita Desktop Environment',
    short_description:
      'An interactive GNOME 47+ web portfolio featuring a draggable Libadwaita window manager, cubic-bezier Genie minimize transitions, and UUID-anchored Supabase RLS.',
    markdown_content: `## Overview

A modern developer portfolio modeled after the **GNOME Desktop Environment** and **Libadwaita** design language, engineered to run as a zero-server static SPA on GitHub Pages backed by Supabase.

### Key Architecture Highlights

- **Window Manager**: Pointer-captured headerbar dragging, 8-way edge/corner resizing, z-index focus stacking, and automatic responsive full-workspace fallback on mobile.
- **Genie Minimize & Restore**: Custom 400ms De Casteljau cubic-bezier funnel deformation smoothly tapering windows into their exact Dock launcher coordinates.
- **Session Lifecycle**: Plymouth systemd boot splash, 2-step GDM lockscreen with Guest & Admin user switching, fullscreen media screensaver, and graceful shutdown sequence.
- **UUID-Based Security**: PostgreSQL Row Level Security anchored strictly to \`auth.uid()\` in \`public.app_admins\` so admin email changes never break write permissions.

### Architecture Summary

| Layer | Technology | Responsibility |
| :--- | :--- | :--- |
| Shell & WM | React 19, Framer Motion | Windows, Dock, Activities, Genie rAF geometry |
| Design System | Tailwind CSS v4, Libadwaita tokens | Dark/Light themes, 7 GNOME accents, typography |
| Backend & CMS | Supabase Postgres, Auth, Storage | Public portfolio reads, RLS-guarded admin writes |

### Implementation Checklist

- [x] Core provider stack & persistent \`localStorage\` preferences
- [x] GNOME Shell chrome & 8-way resizable Libadwaita window manager
- [x] Full session lifecycle & 5-theme real-telemetry desktop widget
- [x] Built-in visitor desktop applications
`,
    thumbnail_url: DEFAULT_WALLPAPER_URL,
    link: 'https://github.com/dnobstr/portfolio',
    category: 'Systems & UI',
    is_featured: true,
    sort_order: 0,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 'demo-telemetry-hud',
    title: 'Real-Time Browser Telemetry Engine',
    short_description:
      'Zero-dependency client telemetry collector and 5-theme desktop HUD measuring viewport metrics, sync health, and live workspace ratios.',
    markdown_content: `## Problem Statement

Most desktop-themed web apps display static or fabricated CPU/RAM gauges. This telemetry engine surfaces **strictly authentic browser and workspace metrics** with predictable formatting and zero background polling overhead.

### Design Principles

> Every number displayed on the desktop widget must trace directly to a real browser API or live React context state.

1. **Pure Formatting Layer**: All meters, uptime counters, and viewport descriptors live in pure TypeScript helpers with 100% deterministic unit tests.
2. **Multi-Theme Presentation**: Five distinct skins (\`adwaita\`, \`kde-glass\`, \`terminal\`, \`conky\`, \`nordic\`) share a single memoized telemetry hook.

\`\`\`ts
export interface DesktopTelemetrySnapshot {
  uptimeSeconds: number;
  viewportLabel: string;
  openAppRatio: number;
  hardwareConcurrency: number | null;
}
\`\`\`

### Supported Metrics

- Live session uptime & wall-clock display with \`tabular-nums\`
- Viewport dimensions + \`devicePixelRatio\`
- Online connectivity & Supabase sync state
- Open applications and active visible windows ratio
`,
    thumbnail_url: null,
    link: 'https://github.com/dnobstr',
    category: 'Developer Tools',
    is_featured: true,
    sort_order: 1,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 'demo-rls-cms',
    title: 'Zero-Backend RLS Content Platform',
    short_description:
      'Direct-to-Postgres CMS pattern leveraging PostgreSQL Row Level Security, Storage bucket MIME policies, and static CDN delivery.',
    markdown_content: `## Why Static + RLS?

Instead of maintaining a bespoke Node/Express admin server, write authorization is enforced directly inside PostgreSQL via a \`SECURITY DEFINER\` helper function with an initPlan-optimized \`(SELECT auth.uid())\` check.

### Security Model

\`\`\`sql
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.app_admins
    WHERE user_id = (SELECT auth.uid())
  );
$$;
\`\`\`

### Guardrails Built In

| Boundary | Protection |
| :--- | :--- |
| Database Tables | Public \`SELECT\`; admin-only \`INSERT\` / \`UPDATE\` / \`DELETE\` |
| Storage Bucket | 25 MB size cap + strict MIME allowlist on \`portfolio-media\` |
| Client Rendering | URL scheme sanitization rejecting \`javascript:\` and \`data:\` URIs |
`,
    thumbnail_url: null,
    link: 'https://github.com/dnobstr/portfolio',
    category: 'Web Apps',
    is_featured: false,
    sort_order: 2,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 'demo-genie-geometry',
    title: 'Cubic-Bezier Genie Geometry Kernel',
    short_description:
      'De Casteljau curve subdivision math driving 60fps window-to-dock funnel animations with mid-flight reversal and reduced-motion bypass.',
    markdown_content: `## Overview

Classic Genie minimize effects distort a window's silhouette along smooth S-curves into a target dock icon. Rather than relying on WebGL shaders, this kernel computes a synchronized CSS \`clip-path: polygon(...)\` funnel and SVG edge highlight on every animation frame.

### Key Techniques

- **Two-Stage Progression**: Pins the top edge briefly during the initial bottom-corner pinch before drawing the entire window down into the dock launcher.
- **Mid-Flight Reversal**: Clicking the dock icon mid-minimize reverses the normalized progress parameter cleanly without visual snaps.
- **Accessibility First**: Honors both OS \`prefers-reduced-motion\` and the in-OS Settings Animations toggle.
`,
    thumbnail_url: null,
    link: null,
    category: 'Systems & UI',
    is_featured: false,
    sort_order: 3,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
];
