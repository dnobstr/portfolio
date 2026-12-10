import { useEffect, useState } from 'react';
import {
  Check,
  Info,
  LayoutGrid,
  Lock,
  LogIn,
  LogOut,
  MonitorOff,
  Palette,
  Power,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { usePortfolioData } from '../../context/PortfolioDataContext';
import { useSession } from '../../context/SessionContext';
import { useTheme, WIDGET_THEMES } from '../../context/ThemeContext';
import { useWindowManager } from '../../context/WindowManagerContext';
import { ADWAITA_ACCENTS } from '../../lib/adwaita';
import { DEFAULT_BOOT_LOGO_URL } from '../../lib/defaults';
import { sanitizeExternalUrl } from '../../lib/format';
import type { WidgetThemeId } from '../../types/session';

type SettingsSectionId = 'appearance' | 'widget' | 'session' | 'about';

interface SettingsAppProps {
  isMobile: boolean;
}

const SETTINGS_SECTIONS: ReadonlyArray<{
  id: SettingsSectionId;
  label: string;
  icon: typeof Palette;
}> = [
  { id: 'appearance', label: 'Appearance', icon: Palette },
  { id: 'widget', label: 'Desktop Widget', icon: LayoutGrid },
  { id: 'session', label: 'Session & Power', icon: Power },
  { id: 'about', label: 'About', icon: Info },
];

function AdwSwitch({
  checked,
  onToggle,
  label,
}: {
  checked: boolean;
  onToggle: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onToggle}
      className="relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors"
      style={{
        backgroundColor: checked ? 'var(--adw-accent)' : 'var(--adw-pill-bg)',
        border: '1px solid var(--adw-border-strong)',
      }}
    >
      <span
        className={`inline-block h-4 w-4 rounded-full bg-white shadow transition-transform ${
          checked ? 'translate-x-5.5' : 'translate-x-1'
        }`}
      />
    </button>
  );
}

function WidgetThemePreview({ themeId }: { themeId: WidgetThemeId }) {
  if (themeId === 'terminal') {
    return (
      <div className="flex h-14 w-full flex-col justify-between rounded-lg border border-emerald-400/25 bg-[#0b1014] p-2 font-mono text-[8px] text-emerald-300">
        <div className="flex justify-between">
          <span>sys@gnome</span>
          <span>12:40</span>
        </div>
        <div className="tracking-tight text-emerald-400">
          [██████░░░░] 60%
        </div>
      </div>
    );
  }

  if (themeId === 'kde-glass') {
    return (
      <div className="flex h-14 w-full flex-col justify-between rounded-lg border border-white/15 bg-gradient-to-br from-slate-900/90 via-indigo-950/85 to-slate-900/90 p-2">
        <div className="h-1.5 w-12 rounded-full bg-white/75" />
        <div className="space-y-1">
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/15">
            <div className="h-full w-3/4 rounded-full bg-sky-400" />
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/15">
            <div className="h-full w-1/2 rounded-full bg-emerald-400" />
          </div>
        </div>
      </div>
    );
  }

  if (themeId === 'conky') {
    return (
      <div className="flex h-14 w-full flex-col justify-between rounded-lg border border-dashed border-white/25 bg-gradient-to-br from-slate-800 to-slate-950 p-2 text-[8px] text-white/85">
        <div className="flex justify-between font-mono">
          <span className="opacity-70">UPTIME</span>
          <span>00:14</span>
        </div>
        <div className="h-px w-full bg-white/25" />
        <div className="flex justify-between font-mono opacity-75">
          <span>APPS</span>
          <span>2/5</span>
        </div>
      </div>
    );
  }

  if (themeId === 'nordic') {
    return (
      <div className="flex h-14 w-full flex-col justify-between rounded-lg border border-[#88c0d0]/30 bg-[#2e3440] p-2">
        <div className="flex items-center justify-between">
          <span className="h-1.5 w-10 rounded-full bg-[#eceff4]/80" />
          <span className="h-2 w-2 rounded-full bg-[#88c0d0]" />
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#434c5e]">
          <div className="h-full w-2/3 rounded-full bg-[#88c0d0]" />
        </div>
      </div>
    );
  }

  // adwaita
  return (
    <div
      className="flex h-14 w-full flex-col justify-between rounded-lg p-2"
      style={{
        backgroundColor: 'var(--adw-window-bg)',
        border: '1px solid var(--adw-border-strong)',
      }}
    >
      <div className="flex items-center justify-between">
        <span
          className="h-1.5 w-12 rounded-full"
          style={{ backgroundColor: 'var(--adw-fg-muted)' }}
        />
        <span
          className="h-2 w-2 rounded-full"
          style={{ backgroundColor: 'var(--adw-accent)' }}
        />
      </div>
      <div
        className="h-1.5 w-full overflow-hidden rounded-full"
        style={{ backgroundColor: 'var(--adw-pill-bg)' }}
      >
        <div
          className="h-full w-2/3 rounded-full"
          style={{ backgroundColor: 'var(--adw-accent)' }}
        />
      </div>
    </div>
  );
}

export function SettingsApp({ isMobile }: SettingsAppProps) {
  const {
    mode,
    accent,
    animationsEnabled,
    widgetTheme,
    showSystemWidget,
    setMode,
    setAccent,
    toggleAnimations,
    setWidgetTheme,
    setShowSystemWidget,
    toggleSystemWidget,
    resetPreferences,
  } = useTheme();
  const { siteConfig, projects, loading, isUsingDefaults, refreshData } =
    usePortfolioData();
  const { lock, sleep, shutdown, powerOn } = useSession();
  const { user, isAdmin, signOut } = useAuth();
  const { openApp } = useWindowManager();

  const [section, setSection] = useState<SettingsSectionId>('appearance');
  const [logoFailed, setLogoFailed] = useState(false);
  const [resetConfirmed, setResetConfirmed] = useState(false);

  const configuredLogo = sanitizeExternalUrl(siteConfig.boot_logo_url);
  const logoSrc =
    !logoFailed && configuredLogo ? configuredLogo : DEFAULT_BOOT_LOGO_URL;

  useEffect(() => {
    setLogoFailed(false);
  }, [configuredLogo]);

  const handleReset = () => {
    resetPreferences();
    setResetConfirmed(true);
    window.setTimeout(() => setResetConfirmed(false), 2000);
  };

  const viewportLabel =
    typeof window !== 'undefined'
      ? `${window.innerWidth} × ${window.innerHeight} (${window.devicePixelRatio.toFixed(1)}×)`
      : '—';

  return (
    <div
      className="flex h-full flex-col overflow-hidden @2xl:flex-row"
      style={{ backgroundColor: 'var(--adw-view-bg)' }}
    >
      {/* GNOME Settings Navigation Sidebar (Desktop / Wide Window) */}
      <aside
        aria-label="Settings sections"
        className="hidden shrink-0 flex-col border-r p-3 @2xl:flex @2xl:w-52"
        style={{
          backgroundColor: 'var(--adw-sidebar-bg)',
          borderColor: 'var(--adw-border)',
        }}
      >
        <nav className="space-y-1">
          {SETTINGS_SECTIONS.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => setSection(item.id)}
                className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium transition-colors"
                style={
                  active
                    ? {
                        backgroundColor: 'var(--adw-accent)',
                        color: 'var(--adw-accent-fg)',
                      }
                    : { color: 'var(--adw-fg)' }
                }
              >
                <Icon className="h-4 w-4 shrink-0 opacity-85" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </aside>

      {/* Compact Horizontal Tabs (Narrow Window / Mobile) */}
      <div
        role="tablist"
        aria-label="Settings sections"
        className="flex shrink-0 gap-1.5 overflow-x-auto border-b px-3 py-2.5 @2xl:hidden"
        style={{
          backgroundColor: 'var(--adw-window-bg)',
          borderColor: 'var(--adw-border)',
        }}
      >
        {SETTINGS_SECTIONS.map((item) => {
          const Icon = item.icon;
          const active = section === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSection(item.id)}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-colors"
              style={
                active
                  ? {
                      backgroundColor: 'var(--adw-accent)',
                      color: 'var(--adw-accent-fg)',
                    }
                  : {
                      backgroundColor: 'var(--adw-pill-bg)',
                      color: 'var(--adw-fg-secondary)',
                    }
              }
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Active Panel Content */}
      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-5 @lg:px-6 @lg:py-6">
        <div className="mx-auto flex w-full max-w-2xl flex-col gap-5">
          {/* ============================================================== */}
          {/* 1. APPEARANCE                                                  */}
          {/* ============================================================== */}
          {section === 'appearance' && (
            <>
              <section className="space-y-2.5">
                <h2 className="px-1 text-xs font-semibold">Style</h2>
                <div className="adw-surface grid grid-cols-2 gap-3 rounded-2xl p-4">
                  {/* Light Style Card */}
                  <button
                    type="button"
                    aria-pressed={mode === 'light'}
                    onClick={() => setMode('light')}
                    className="flex flex-col items-center gap-2 rounded-xl p-2 text-xs font-medium transition-all"
                    style={{
                      outline:
                        mode === 'light'
                          ? '2px solid var(--adw-accent)'
                          : '1px solid var(--adw-border)',
                      outlineOffset: '2px',
                      backgroundColor:
                        mode === 'light'
                          ? 'var(--adw-accent-soft)'
                          : 'transparent',
                    }}
                  >
                    <div className="relative h-20 w-full overflow-hidden rounded-lg border border-black/10 bg-gradient-to-br from-sky-200 via-indigo-100 to-amber-100">
                      <div className="h-2.5 w-full bg-black/85" />
                      <div className="mx-3 mt-2.5 h-11 rounded-md border border-black/10 bg-white shadow-sm">
                        <div className="h-2.5 border-b border-black/10 bg-[#ebebee]" />
                        <div className="space-y-1 p-1.5">
                          <div className="h-1.5 w-10 rounded-full bg-black/20" />
                          <div className="h-1.5 w-14 rounded-full bg-black/10" />
                        </div>
                      </div>
                    </div>
                    <span>Default (Light)</span>
                  </button>

                  {/* Dark Style Card */}
                  <button
                    type="button"
                    aria-pressed={mode === 'dark'}
                    onClick={() => setMode('dark')}
                    className="flex flex-col items-center gap-2 rounded-xl p-2 text-xs font-medium transition-all"
                    style={{
                      outline:
                        mode === 'dark'
                          ? '2px solid var(--adw-accent)'
                          : '1px solid var(--adw-border)',
                      outlineOffset: '2px',
                      backgroundColor:
                        mode === 'dark'
                          ? 'var(--adw-accent-soft)'
                          : 'transparent',
                    }}
                  >
                    <div className="relative h-20 w-full overflow-hidden rounded-lg border border-white/10 bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-800">
                      <div className="h-2.5 w-full bg-black" />
                      <div className="mx-3 mt-2.5 h-11 rounded-md border border-white/15 bg-[#242424] shadow-md">
                        <div className="h-2.5 border-b border-white/10 bg-[#303030]" />
                        <div className="space-y-1 p-1.5">
                          <div className="h-1.5 w-10 rounded-full bg-white/30" />
                          <div className="h-1.5 w-14 rounded-full bg-white/15" />
                        </div>
                      </div>
                    </div>
                    <span>Dark</span>
                  </button>
                </div>
              </section>

              <section className="space-y-2.5">
                <div className="flex items-center justify-between px-1">
                  <h2 className="text-xs font-semibold">Accent Color</h2>
                  <span
                    className="text-[11px] capitalize"
                    style={{ color: 'var(--adw-fg-muted)' }}
                  >
                    {accent}
                  </span>
                </div>
                <div className="adw-surface flex flex-wrap items-center justify-between gap-2.5 rounded-2xl p-4">
                  {ADWAITA_ACCENTS.map((swatch) => {
                    const active = accent === swatch.id;
                    return (
                      <button
                        key={swatch.id}
                        type="button"
                        aria-label={`Select ${swatch.label} accent`}
                        aria-pressed={active}
                        onClick={() => setAccent(swatch.id)}
                        className="flex flex-col items-center gap-1.5 rounded-xl px-2 py-1.5 transition-colors hover:bg-black/5 dark:hover:bg-white/5"
                      >
                        <span
                          className="flex h-8 w-8 items-center justify-center rounded-full shadow-sm transition-transform hover:scale-105"
                          style={{
                            backgroundColor: swatch.hex,
                            outline: active
                              ? '2px solid var(--adw-fg)'
                              : 'none',
                            outlineOffset: '2px',
                          }}
                        >
                          {active && (
                            <Check
                              className="h-4 w-4 text-white"
                              strokeWidth={3}
                            />
                          )}
                        </span>
                        <span
                          className="text-[10px] font-medium"
                          style={{
                            color: active
                              ? 'var(--adw-fg)'
                              : 'var(--adw-fg-muted)',
                          }}
                        >
                          {swatch.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>

              <section className="space-y-2.5">
                <h2 className="px-1 text-xs font-semibold">
                  Motion & Accessibility
                </h2>
                <div className="adw-surface flex items-center justify-between gap-4 rounded-2xl px-4 py-3.5">
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl"
                      style={{
                        backgroundColor: 'var(--adw-accent-soft)',
                        color: 'var(--adw-accent)',
                      }}
                    >
                      <Sparkles className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold">
                        Enable Animations
                      </div>
                      <div
                        className="text-[11px]"
                        style={{ color: 'var(--adw-fg-muted)' }}
                      >
                        Controls Genie minimize curves, spring physics, and
                        boot/shutdown pacing.
                      </div>
                    </div>
                  </div>
                  <AdwSwitch
                    checked={animationsEnabled}
                    onToggle={toggleAnimations}
                    label="Enable Animations"
                  />
                </div>
              </section>
            </>
          )}

          {/* ============================================================== */}
          {/* 2. DESKTOP WIDGET                                              */}
          {/* ============================================================== */}
          {section === 'widget' && (
            <>
              <section className="space-y-2.5">
                <h2 className="px-1 text-xs font-semibold">
                  System Telemetry Overlay
                </h2>
                <div className="adw-surface flex items-center justify-between gap-4 rounded-2xl px-4 py-3.5">
                  <div className="min-w-0">
                    <div className="text-xs font-semibold">
                      Show Desktop System Widget
                    </div>
                    <div
                      className="text-[11px]"
                      style={{ color: 'var(--adw-fg-muted)' }}
                    >
                      Pinned top-right over the wallpaper with live clock,
                      uptime, viewport, and sync metrics.
                      {isMobile &&
                        ' Automatically hidden on compact mobile viewports (< 768px).'}
                    </div>
                  </div>
                  <AdwSwitch
                    checked={showSystemWidget}
                    onToggle={toggleSystemWidget}
                    label="Show Desktop System Widget"
                  />
                </div>
              </section>

              <section className="space-y-2.5">
                <h2 className="px-1 text-xs font-semibold">Widget Theme</h2>
                <div className="grid grid-cols-1 gap-3 @md:grid-cols-2">
                  {WIDGET_THEMES.map((themeItem) => {
                    const active = widgetTheme === themeItem.id;
                    return (
                      <button
                        key={themeItem.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => {
                          setWidgetTheme(themeItem.id);
                          if (!showSystemWidget) {
                            setShowSystemWidget(true);
                          }
                        }}
                        className="adw-surface flex flex-col gap-2.5 rounded-2xl p-3.5 text-left transition-all"
                        style={{
                          outline: active
                            ? '2px solid var(--adw-accent)'
                            : 'none',
                          outlineOffset: '1px',
                        }}
                      >
                        <WidgetThemePreview themeId={themeItem.id} />
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="text-xs font-semibold">
                              {themeItem.label}
                            </div>
                            <p
                              className="mt-0.5 text-[11px] leading-snug"
                              style={{ color: 'var(--adw-fg-muted)' }}
                            >
                              {themeItem.description}
                            </p>
                          </div>
                          {active && (
                            <span
                              className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full"
                              style={{
                                backgroundColor: 'var(--adw-accent)',
                                color: 'var(--adw-accent-fg)',
                              }}
                            >
                              <Check className="h-3 w-3" strokeWidth={3} />
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>
            </>
          )}

          {/* ============================================================== */}
          {/* 3. SESSION & POWER                                             */}
          {/* ============================================================== */}
          {section === 'session' && (
            <>
              <section className="space-y-2.5">
                <h2 className="px-1 text-xs font-semibold">Session Actions</h2>
                <div
                  className="adw-surface divide-y overflow-hidden rounded-2xl"
                  style={{ borderColor: 'var(--adw-border)' }}
                >
                  <div
                    className="flex items-center justify-between gap-3 px-4 py-3"
                    style={{ borderColor: 'var(--adw-border)' }}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold">Lock Screen</div>
                      <div
                        className="text-[11px]"
                        style={{ color: 'var(--adw-fg-muted)' }}
                      >
                        Raise the 2-step GDM Shield curtain and user switcher.
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => lock('guest')}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium"
                      style={{
                        backgroundColor: 'var(--adw-pill-bg)',
                        color: 'var(--adw-fg)',
                      }}
                    >
                      <Lock className="h-3.5 w-3.5" />
                      <span>Lock</span>
                    </button>
                  </div>

                  <div
                    className="flex items-center justify-between gap-3 px-4 py-3"
                    style={{ borderColor: 'var(--adw-border)' }}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold">Screensaver</div>
                      <div
                        className="text-[11px]"
                        style={{ color: 'var(--adw-fg-muted)' }}
                      >
                        Enter fullscreen ambient screensaver mode.
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={sleep}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium"
                      style={{
                        backgroundColor: 'var(--adw-pill-bg)',
                        color: 'var(--adw-fg)',
                      }}
                    >
                      <MonitorOff className="h-3.5 w-3.5" />
                      <span>Sleep</span>
                    </button>
                  </div>

                  <div
                    className="flex items-center justify-between gap-3 px-4 py-3"
                    style={{ borderColor: 'var(--adw-border)' }}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold">
                        Replay Boot Splash
                      </div>
                      <div
                        className="text-[11px]"
                        style={{ color: 'var(--adw-fg-muted)' }}
                      >
                        Preview the Plymouth systemd startup sequence again.
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={powerOn}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium"
                      style={{
                        backgroundColor: 'var(--adw-pill-bg)',
                        color: 'var(--adw-fg)',
                      }}
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>Reboot</span>
                    </button>
                  </div>

                  <div
                    className="flex items-center justify-between gap-3 px-4 py-3"
                    style={{ borderColor: 'var(--adw-border)' }}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold">Shut Down</div>
                      <div
                        className="text-[11px]"
                        style={{ color: 'var(--adw-fg-muted)' }}
                      >
                        Close all open windows and run the systemd shutdown
                        sequence.
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={shutdown}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold text-white transition-opacity hover:opacity-90"
                      style={{ backgroundColor: 'var(--adw-destructive)' }}
                    >
                      <Power className="h-3.5 w-3.5" />
                      <span>Power Off</span>
                    </button>
                  </div>
                </div>
              </section>

              <section className="space-y-2.5">
                <h2 className="px-1 text-xs font-semibold">
                  Administrator Account
                </h2>
                <div className="adw-surface flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3.5">
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
                      style={{
                        backgroundColor: isAdmin
                          ? 'var(--adw-accent-soft)'
                          : 'var(--adw-pill-bg)',
                        color: isAdmin
                          ? 'var(--adw-accent)'
                          : 'var(--adw-fg-muted)',
                      }}
                    >
                      <ShieldCheck className="h-4.5 w-4.5" />
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold">
                        {isAdmin ? 'Verified Administrator' : 'Guest Session'}
                      </div>
                      <div
                        className="truncate text-[11px]"
                        style={{ color: 'var(--adw-fg-muted)' }}
                      >
                        {isAdmin
                          ? (user?.email ?? 'Authenticated via app_admins UUID')
                          : 'Read-only visitor mode · Sign in to manage portfolio content.'}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {isAdmin ? (
                      <>
                        <button
                          type="button"
                          onClick={() => openApp('admin')}
                          className="rounded-full px-3 py-1.5 text-xs font-semibold"
                          style={{
                            backgroundColor: 'var(--adw-accent)',
                            color: 'var(--adw-accent-fg)',
                          }}
                        >
                          Admin Panel
                        </button>
                        <button
                          type="button"
                          onClick={() => void signOut()}
                          className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-medium"
                          style={{
                            backgroundColor: 'var(--adw-pill-bg)',
                            color: 'var(--adw-fg)',
                          }}
                        >
                          <LogOut className="h-3.5 w-3.5" />
                          <span>Sign Out</span>
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => lock('admin')}
                        className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold"
                        style={{
                          backgroundColor: 'var(--adw-accent)',
                          color: 'var(--adw-accent-fg)',
                        }}
                      >
                        <LogIn className="h-3.5 w-3.5" />
                        <span>Admin Login</span>
                      </button>
                    )}
                  </div>
                </div>
              </section>
            </>
          )}

          {/* ============================================================== */}
          {/* 4. ABOUT SYSTEM                                                */}
          {/* ============================================================== */}
          {section === 'about' && (
            <>
              <section className="adw-surface flex flex-col items-center rounded-2xl p-6 text-center">
                <div
                  className="mb-3 flex h-16 w-16 items-center justify-center rounded-2xl p-2"
                  style={{
                    backgroundColor: 'var(--adw-window-bg)',
                    border: '1px solid var(--adw-border)',
                  }}
                >
                  <img
                    src={logoSrc}
                    alt={`${siteConfig.profile_name} logo`}
                    onError={() => setLogoFailed(true)}
                    className="h-full w-full object-contain"
                  />
                </div>
                <h2 className="text-base font-bold tracking-tight">
                  GNOME Desktop Portfolio
                </h2>
                <p
                  className="mt-0.5 text-xs"
                  style={{ color: 'var(--adw-fg-secondary)' }}
                >
                  {siteConfig.profile_name} · Libadwaita Web Shell
                </p>
                <span
                  className="mt-2.5 rounded-full px-2.5 py-0.5 font-mono text-[11px] font-medium"
                  style={{
                    backgroundColor: 'var(--adw-accent-soft)',
                    color: 'var(--adw-accent)',
                  }}
                >
                  Phase 2.0.4
                </span>
              </section>

              <section className="space-y-2.5">
                <h3
                  className="px-1 text-[11px] font-semibold tracking-wider uppercase"
                  style={{ color: 'var(--adw-fg-muted)' }}
                >
                  System Details
                </h3>
                <div
                  className="adw-surface divide-y overflow-hidden rounded-2xl text-xs"
                  style={{ borderColor: 'var(--adw-border)' }}
                >
                  <div
                    className="flex items-center justify-between gap-3 px-4 py-3"
                    style={{ borderColor: 'var(--adw-border)' }}
                  >
                    <span style={{ color: 'var(--adw-fg-secondary)' }}>
                      Data Source
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="font-medium">
                        {isUsingDefaults ? 'Local Defaults' : 'Supabase Live'}
                      </span>
                      <button
                        type="button"
                        disabled={loading}
                        onClick={() => void refreshData()}
                        className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium disabled:opacity-50"
                        style={{
                          backgroundColor: 'var(--adw-pill-bg)',
                          color: 'var(--adw-fg)',
                        }}
                      >
                        <RefreshCw
                          className={`h-3 w-3 ${loading ? 'animate-spin' : ''}`}
                        />
                        <span>Refresh</span>
                      </button>
                    </div>
                  </div>

                  <div
                    className="flex items-center justify-between gap-3 px-4 py-3"
                    style={{ borderColor: 'var(--adw-border)' }}
                  >
                    <span style={{ color: 'var(--adw-fg-secondary)' }}>
                      Loaded Projects
                    </span>
                    <span className="tabular-nums font-mono font-medium">
                      {projects.length}
                    </span>
                  </div>

                  <div
                    className="flex items-center justify-between gap-3 px-4 py-3"
                    style={{ borderColor: 'var(--adw-border)' }}
                  >
                    <span style={{ color: 'var(--adw-fg-secondary)' }}>
                      Display Resolution
                    </span>
                    <span className="tabular-nums font-mono font-medium">
                      {viewportLabel}
                    </span>
                  </div>

                  <div
                    className="flex items-center justify-between gap-3 px-4 py-3"
                    style={{ borderColor: 'var(--adw-border)' }}
                  >
                    <span style={{ color: 'var(--adw-fg-secondary)' }}>
                      Active Theme
                    </span>
                    <span className="font-medium capitalize">
                      {mode} · {accent}
                    </span>
                  </div>
                </div>
              </section>

              <section className="space-y-2.5">
                <h3
                  className="px-1 text-[11px] font-semibold tracking-wider uppercase"
                  style={{ color: 'var(--adw-fg-muted)' }}
                >
                  Preferences Maintenance
                </h3>
                <div className="adw-surface flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3.5">
                  <div className="min-w-0">
                    <div className="text-xs font-semibold">
                      Reset Appearance Preferences
                    </div>
                    <div
                      className="text-[11px]"
                      style={{ color: 'var(--adw-fg-muted)' }}
                    >
                      Restore default dark mode, blue accent, animations, and
                      Adwaita widget skin.
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleReset}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium"
                    style={{
                      backgroundColor: 'var(--adw-pill-bg)',
                      color: 'var(--adw-fg)',
                    }}
                  >
                    {resetConfirmed ? (
                      <>
                        <Check
                          className="h-3.5 w-3.5"
                          style={{ color: 'var(--adw-success)' }}
                        />
                        <span>Restored</span>
                      </>
                    ) : (
                      <>
                        <RotateCcw className="h-3.5 w-3.5" />
                        <span>Reset Defaults</span>
                      </>
                    )}
                  </button>
                </div>
              </section>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
