import { useAuth } from '../../context/AuthContext';
import { usePortfolioData } from '../../context/PortfolioDataContext';
import { useTheme, WIDGET_THEMES } from '../../context/ThemeContext';
import { ADWAITA_ACCENTS, APP_REGISTRY } from '../../lib/adwaita';
import type { AppId } from '../../types/window';
import { AppIcon } from '../shell/AppIcon';

interface AppPlaceholderProps {
  appId: AppId;
}

export function AppPlaceholder({ appId }: AppPlaceholderProps) {
  const definition = APP_REGISTRY[appId];
  const { siteConfig, projects, isUsingDefaults } = usePortfolioData();
  const {
    mode,
    accent,
    animationsEnabled,
    widgetTheme,
    showSystemWidget,
    toggleMode,
    setAccent,
    toggleAnimations,
    setWidgetTheme,
    toggleSystemWidget,
  } = useTheme();
  const { user, isAdmin } = useAuth();

  const activeWidgetLabel =
    WIDGET_THEMES.find((item) => item.id === widgetTheme)?.label ?? widgetTheme;

  return (
    <div
      className="flex h-full flex-col gap-5 overflow-y-auto p-5 sm:p-6"
      style={{ backgroundColor: 'var(--adw-view-bg)' }}
    >
      {/* Header Summary Card */}
      <div className="adw-surface flex items-center gap-4 rounded-2xl p-4">
        <AppIcon appId={appId} size="lg" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-base font-semibold tracking-tight">
              {definition.name}
            </h2>
            <span
              className="rounded-full px-2 py-0.5 text-[11px] font-medium"
              style={{
                backgroundColor: 'var(--adw-accent-soft)',
                color: 'var(--adw-fg)',
              }}
            >
              Phase 2.0.3 Shell Preview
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

      {/* Live Context Preview by App */}
      {appId === 'projects' && (
        <section className="adw-surface space-y-3 rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold">Loaded Projects</span>
            <span
              className="font-mono"
              style={{ color: 'var(--adw-fg-muted)' }}
            >
              {projects.length} total ·{' '}
              {isUsingDefaults ? 'Local Defaults' : 'Supabase Live'}
            </span>
          </div>
          <div className="space-y-2">
            {projects.slice(0, 5).map((project) => (
              <div
                key={project.id}
                className="flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-xs"
                style={{
                  backgroundColor: 'var(--adw-window-bg)',
                  border: '1px solid var(--adw-border)',
                }}
              >
                <div className="min-w-0">
                  <div className="truncate font-medium">{project.title}</div>
                  <div
                    className="truncate text-[11px]"
                    style={{ color: 'var(--adw-fg-muted)' }}
                  >
                    {project.short_description}
                  </div>
                </div>
                <span
                  className="shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium"
                  style={{ backgroundColor: 'var(--adw-pill-bg)' }}
                >
                  {project.category}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {appId === 'about' && (
        <section className="adw-surface space-y-3 rounded-2xl p-4 text-xs">
          <div>
            <div className="text-sm font-semibold">
              {siteConfig.profile_name}
            </div>
            <div style={{ color: 'var(--adw-fg-secondary)' }}>
              {siteConfig.profile_title}
            </div>
          </div>
          <p
            className="leading-relaxed"
            style={{ color: 'var(--adw-fg-secondary)' }}
          >
            {siteConfig.profile_bio}
          </p>
          {siteConfig.tech_stack.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {siteConfig.tech_stack.map((tech) => (
                <span
                  key={tech}
                  className="rounded-full px-2.5 py-0.5 text-[11px] font-medium"
                  style={{ backgroundColor: 'var(--adw-pill-bg)' }}
                >
                  {tech}
                </span>
              ))}
            </div>
          )}
        </section>
      )}

      {appId === 'documents' && (
        <section className="adw-surface space-y-2.5 rounded-2xl p-4 text-xs">
          <div className="font-semibold">Resume / CV Metadata</div>
          <div
            className="flex items-center justify-between rounded-xl px-3 py-2.5"
            style={{
              backgroundColor: 'var(--adw-window-bg)',
              border: '1px solid var(--adw-border)',
            }}
          >
            <span className="font-mono">{siteConfig.resume_filename}</span>
            <span style={{ color: 'var(--adw-fg-muted)' }}>
              {siteConfig.resume_url ? 'URL configured' : 'Default placeholder'}
            </span>
          </div>
        </section>
      )}

      {appId === 'text-editor' && (
        <section className="adw-surface flex-1 rounded-2xl p-4">
          <div
            className="mb-2 font-mono text-[11px]"
            style={{ color: 'var(--adw-fg-muted)' }}
          >
            readme.txt (read-only preview)
          </div>
          <pre
            className="overflow-x-auto font-mono text-xs leading-relaxed whitespace-pre-wrap"
            style={{ color: 'var(--adw-fg-secondary)' }}
          >
            {siteConfig.readme_content}
          </pre>
        </section>
      )}

      {appId === 'settings' && (
        <section className="adw-surface space-y-4 rounded-2xl p-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="font-semibold">Live Appearance Preview</div>
              <div style={{ color: 'var(--adw-fg-muted)' }}>
                Style: {mode} · Accent: {accent} · Widget: {activeWidgetLabel}
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={toggleMode}
                className="rounded-full px-3 py-1 font-medium transition-colors"
                style={{ backgroundColor: 'var(--adw-pill-bg)' }}
              >
                Toggle {mode === 'dark' ? 'Light' : 'Dark'}
              </button>
              <button
                type="button"
                onClick={toggleAnimations}
                className="rounded-full px-3 py-1 font-medium transition-colors"
                style={{ backgroundColor: 'var(--adw-pill-bg)' }}
              >
                Motion: {animationsEnabled ? 'On' : 'Off'}
              </button>
              <button
                type="button"
                onClick={toggleSystemWidget}
                className="rounded-full px-3 py-1 font-medium transition-colors"
                style={{ backgroundColor: 'var(--adw-pill-bg)' }}
              >
                Widget: {showSystemWidget ? 'On' : 'Off'}
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {ADWAITA_ACCENTS.map((swatch) => (
              <button
                key={swatch.id}
                type="button"
                aria-label={`Select ${swatch.label} accent`}
                onClick={() => setAccent(swatch.id)}
                className="h-6 w-6 rounded-full transition-transform hover:scale-110"
                style={{
                  backgroundColor: swatch.hex,
                  outline:
                    accent === swatch.id ? '2px solid var(--adw-fg)' : 'none',
                  outlineOffset: '2px',
                }}
              />
            ))}
          </div>

          <div className="flex flex-wrap gap-1.5 pt-1">
            {WIDGET_THEMES.map((themeItem) => {
              const active = widgetTheme === themeItem.id;
              return (
                <button
                  key={themeItem.id}
                  type="button"
                  onClick={() => setWidgetTheme(themeItem.id)}
                  className="rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors"
                  style={
                    active
                      ? {
                          backgroundColor: 'var(--adw-accent)',
                          color: 'var(--adw-accent-fg)',
                        }
                      : { backgroundColor: 'var(--adw-pill-bg)' }
                  }
                >
                  {themeItem.label}
                </button>
              );
            })}
          </div>
        </section>
      )}

      {appId === 'admin' && (
        <section className="adw-surface space-y-2 rounded-2xl p-4 text-xs">
          <div className="font-semibold">Administrator Session</div>
          <p style={{ color: 'var(--adw-fg-secondary)' }}>
            Status: {isAdmin ? 'Verified Admin UUID' : 'Unauthorized'}
            {user?.email ? ` · ${user.email}` : ''}
          </p>
        </section>
      )}

      <p
        className="mt-auto text-center text-[11px]"
        style={{ color: 'var(--adw-fg-muted)' }}
      >
        Full {definition.name} application view will be implemented in upcoming
        phases.
      </p>
    </div>
  );
}
