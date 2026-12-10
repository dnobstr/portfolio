import { Database, FileText, Image, KeyRound, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { usePortfolioData } from '../../context/PortfolioDataContext';
import { APP_REGISTRY } from '../../lib/adwaita';
import type { AppId } from '../../types/window';
import { AppIcon } from '../shell/AppIcon';

interface AppPlaceholderProps {
  appId: AppId;
}

const UPCOMING_ADMIN_MODULES = [
  {
    icon: Database,
    title: 'Projects CRUD & Markdown Editor',
    description: 'Create, reorder, feature, and publish Markdown case studies.',
  },
  {
    icon: Image,
    title: 'Branding & Media Uploads',
    description:
      'Upload wallpaper, boot logo, avatar, screensaver, and resume PDF to portfolio-media.',
  },
  {
    icon: FileText,
    title: 'Profile & readme.txt Editor',
    description: 'Edit bio, tech stack, social links, and welcome notes live.',
  },
  {
    icon: KeyRound,
    title: 'Admin Credentials (UUID RLS)',
    description:
      'Update login email or password safely without losing app_admins privileges.',
  },
] as const;

export function AppPlaceholder({ appId }: AppPlaceholderProps) {
  const definition = APP_REGISTRY[appId];
  const { projects, isUsingDefaults } = usePortfolioData();
  const { user, isAdmin } = useAuth();

  return (
    <div
      className="flex h-full flex-col gap-5 overflow-y-auto p-5 sm:p-6"
      style={{ backgroundColor: 'var(--adw-view-bg)' }}
    >
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-5">
        {/* Header Summary Card */}
        <div className="adw-surface flex items-center gap-4 rounded-2xl p-4">
          <AppIcon appId={appId} size="lg" />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-semibold tracking-tight">
                {definition.name}
              </h2>
              <span
                className="rounded-full px-2.5 py-0.5 text-[11px] font-medium"
                style={{
                  backgroundColor: 'var(--adw-accent-soft)',
                  color: 'var(--adw-fg)',
                }}
              >
                Phase 2.0.5 CMS Preview
              </span>
            </div>
            <p
              className="mt-1 text-xs leading-relaxed"
              style={{ color: 'var(--adw-fg-secondary)' }}
            >
              {definition.description}
            </p>
          </div>
        </div>

        {/* Verified Admin Session Card */}
        <section className="adw-surface space-y-2.5 rounded-2xl p-4 text-xs">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-semibold">
              <ShieldCheck
                className="h-4 w-4"
                style={{ color: 'var(--adw-success)' }}
              />
              <span>Administrator Session</span>
            </div>
            <span
              className="rounded-full px-2 py-0.5 font-mono text-[11px]"
              style={{ backgroundColor: 'var(--adw-pill-bg)' }}
            >
              {isUsingDefaults ? 'Local Defaults' : 'Supabase Live'} ·{' '}
              {projects.length} projects
            </span>
          </div>
          <p style={{ color: 'var(--adw-fg-secondary)' }}>
            Status: {isAdmin ? 'Verified Admin UUID' : 'Unauthorized'}
            {user?.email ? ` · ${user.email}` : ''}
          </p>
        </section>

        {/* Planned Phase 2.0.5 Admin Modules */}
        <section className="space-y-2.5">
          <h3
            className="px-1 text-[11px] font-semibold tracking-wider uppercase"
            style={{ color: 'var(--adw-fg-muted)' }}
          >
            Scheduled for Phase 2.0.5
          </h3>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {UPCOMING_ADMIN_MODULES.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="adw-surface flex items-start gap-3 rounded-2xl p-3.5"
                >
                  <span
                    className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl"
                    style={{
                      backgroundColor: 'var(--adw-accent-soft)',
                      color: 'var(--adw-accent)',
                    }}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold">{item.title}</div>
                    <p
                      className="mt-0.5 text-[11px] leading-relaxed"
                      style={{ color: 'var(--adw-fg-secondary)' }}
                    >
                      {item.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
