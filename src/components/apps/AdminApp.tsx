import { useState } from 'react';
import {
  Database,
  FileText,
  FolderKanban,
  Image as ImageIcon,
  KeyRound,
  LogIn,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { usePortfolioData } from '../../context/PortfolioDataContext';
import { useSession } from '../../context/SessionContext';
import { isSupabaseConfigured } from '../../lib/supabase';
import { BrandingMediaSection } from './admin/BrandingMediaSection';
import { CredentialsSection } from './admin/CredentialsSection';
import { ProfileReadmeSection } from './admin/ProfileReadmeSection';
import { ProjectsSection } from './admin/ProjectsSection';

type AdminSectionId = 'projects' | 'branding' | 'profile' | 'credentials';

interface AdminAppProps {
  isMobile: boolean;
}

const ADMIN_SECTIONS: ReadonlyArray<{
  id: AdminSectionId;
  label: string;
  shortLabel: string;
  icon: typeof FolderKanban;
}> = [
  {
    id: 'projects',
    label: 'Projects',
    shortLabel: 'Projects',
    icon: FolderKanban,
  },
  {
    id: 'branding',
    label: 'Branding & Media',
    shortLabel: 'Media',
    icon: ImageIcon,
  },
  {
    id: 'profile',
    label: 'Profile & Readme',
    shortLabel: 'Profile',
    icon: FileText,
  },
  {
    id: 'credentials',
    label: 'Credentials',
    shortLabel: 'Security',
    icon: KeyRound,
  },
];

export function AdminApp({ isMobile }: AdminAppProps) {
  const { user, isAdmin, authLoading } = useAuth();
  const { liveProjects, loading, isUsingDefaults, refreshData } =
    usePortfolioData();
  const { lock } = useSession();

  const [activeSection, setActiveSection] =
    useState<AdminSectionId>('projects');
  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = async () => {
    setRefreshing(true);
    await refreshData();
    setRefreshing(false);
  };

  if (!isSupabaseConfigured) {
    return (
      <div
        className="flex h-full items-center justify-center overflow-y-auto p-6"
        style={{ backgroundColor: 'var(--adw-view-bg)' }}
      >
        <div className="adw-surface flex w-full max-w-md flex-col items-center rounded-2xl p-6 text-center">
          <span
            className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl"
            style={{
              backgroundColor: 'var(--adw-accent-soft)',
              color: 'var(--adw-accent)',
            }}
          >
            <Database className="h-6 w-6" />
          </span>
          <h2 className="text-base font-semibold">Supabase Not Configured</h2>
          <p
            className="mt-2 text-xs leading-relaxed"
            style={{ color: 'var(--adw-fg-secondary)' }}
          >
            Set <code className="font-mono">VITE_SUPABASE_URL</code> and{' '}
            <code className="font-mono">VITE_SUPABASE_ANON_KEY</code> in your
            environment to unlock the in-OS Admin CMS.
          </p>
        </div>
      </div>
    );
  }

  if (!authLoading && !isAdmin) {
    return (
      <div
        className="flex h-full items-center justify-center overflow-y-auto p-6"
        style={{ backgroundColor: 'var(--adw-view-bg)' }}
      >
        <div className="adw-surface flex w-full max-w-md flex-col items-center rounded-2xl p-6 text-center">
          <span
            className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl"
            style={{
              backgroundColor: 'var(--adw-pill-bg)',
              color: 'var(--adw-destructive)',
            }}
          >
            <ShieldAlert className="h-6 w-6" />
          </span>
          <h2 className="text-base font-semibold">Administrator Access Only</h2>
          <p
            className="mt-2 text-xs leading-relaxed"
            style={{ color: 'var(--adw-fg-secondary)' }}
          >
            Sign in with a verified Administrator account registered in{' '}
            <code className="font-mono">public.app_admins</code> to manage
            portfolio content.
          </p>
          <button
            type="button"
            onClick={() => lock('admin')}
            className="mt-4 inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition-opacity hover:opacity-90"
            style={{
              backgroundColor: 'var(--adw-accent)',
              color: 'var(--adw-accent-fg)',
            }}
          >
            <LogIn className="h-3.5 w-3.5" />
            <span>Open Admin Login</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      className="flex h-full flex-col overflow-hidden @2xl:flex-row"
      style={{ backgroundColor: 'var(--adw-view-bg)' }}
    >
      {/* Left Navigation Sidebar (Desktop / Wide Window) */}
      <aside
        aria-label="Admin CMS sections"
        className="hidden w-[220px] shrink-0 flex-col justify-between border-r p-3 @2xl:flex"
        style={{
          backgroundColor: 'var(--adw-sidebar-bg)',
          borderColor: 'var(--adw-border)',
        }}
      >
        <div className="space-y-3">
          <div className="px-2 pt-1">
            <div className="flex items-center gap-1.5 text-xs font-semibold">
              <ShieldCheck
                className="h-3.5 w-3.5 shrink-0"
                style={{ color: 'var(--adw-success)' }}
              />
              <span>Admin CMS</span>
            </div>
            <p
              className="mt-0.5 truncate font-mono text-[10px]"
              style={{ color: 'var(--adw-fg-muted)' }}
              title={user?.email ?? ''}
            >
              {user?.email ?? 'Verified Admin'}
            </p>
          </div>

          <nav className="space-y-1">
            {ADMIN_SECTIONS.map((section) => {
              const Icon = section.icon;
              const isActive = activeSection === section.id;
              return (
                <button
                  key={section.id}
                  type="button"
                  onClick={() => setActiveSection(section.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className="flex w-full items-center justify-between gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium transition-colors"
                  style={{
                    backgroundColor: isActive
                      ? 'var(--adw-accent-soft)'
                      : 'transparent',
                    color: isActive ? 'var(--adw-fg)' : 'var(--adw-fg-secondary)',
                  }}
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <Icon
                      className="h-4 w-4 shrink-0"
                      style={{
                        color: isActive
                          ? 'var(--adw-accent)'
                          : 'var(--adw-fg-muted)',
                      }}
                    />
                    <span className="truncate">{section.label}</span>
                  </span>
                  {section.id === 'projects' && (
                    <span
                      className="tabular-nums rounded-full px-1.5 py-0.5 font-mono text-[10px]"
                      style={{
                        backgroundColor: 'var(--adw-pill-bg)',
                        color: 'var(--adw-fg-muted)',
                      }}
                    >
                      {liveProjects.length}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div
          className="space-y-2 border-t pt-3"
          style={{ borderColor: 'var(--adw-border)' }}
        >
          <div className="flex items-center justify-between px-1 text-[10px]">
            <span style={{ color: 'var(--adw-fg-muted)' }}>Data Source</span>
            <span
              className="font-mono font-medium"
              style={{
                color: isUsingDefaults
                  ? 'var(--adw-warning)'
                  : 'var(--adw-success)',
              }}
            >
              {isUsingDefaults ? 'Defaults' : 'Supabase Live'}
            </span>
          </div>
          <button
            type="button"
            disabled={refreshing || loading}
            onClick={() => void handleRefresh()}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl px-3 py-1.5 text-[11px] font-medium transition-colors disabled:opacity-50"
            style={{
              backgroundColor: 'var(--adw-pill-bg)',
              color: 'var(--adw-fg)',
            }}
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${refreshing || loading ? 'animate-spin' : ''}`}
            />
            <span>Refresh Data</span>
          </button>
        </div>
      </aside>

      {/* Compact Top Tab Strip (Narrow Window / Mobile) */}
      <div
        className="flex shrink-0 items-center justify-between gap-2 border-b px-3 py-2 @2xl:hidden"
        style={{
          backgroundColor: 'var(--adw-sidebar-bg)',
          borderColor: 'var(--adw-border)',
        }}
      >
        <div className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto">
          {ADMIN_SECTIONS.map((section) => {
            const Icon = section.icon;
            const isActive = activeSection === section.id;
            return (
              <button
                key={section.id}
                type="button"
                onClick={() => setActiveSection(section.id)}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-colors"
                style={{
                  backgroundColor: isActive
                    ? 'var(--adw-accent)'
                    : 'var(--adw-pill-bg)',
                  color: isActive
                    ? 'var(--adw-accent-fg)'
                    : 'var(--adw-fg-secondary)',
                }}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{isMobile ? section.shortLabel : section.label}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          disabled={refreshing || loading}
          onClick={() => void handleRefresh()}
          aria-label="Refresh Supabase data"
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full"
          style={{
            backgroundColor: 'var(--adw-pill-bg)',
            color: 'var(--adw-fg)',
          }}
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${refreshing || loading ? 'animate-spin' : ''}`}
          />
        </button>
      </div>

      {/* Main Content Pane */}
      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-5 @lg:px-6">
        <div className="mx-auto w-full max-w-4xl">
          {activeSection === 'projects' && <ProjectsSection />}
          {activeSection === 'branding' && <BrandingMediaSection />}
          {activeSection === 'profile' && <ProfileReadmeSection />}
          {activeSection === 'credentials' && <CredentialsSection />}
        </div>
      </div>
    </div>
  );
}
