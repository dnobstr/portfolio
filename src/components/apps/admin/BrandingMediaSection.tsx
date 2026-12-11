import { useEffect, useMemo, useState } from 'react';
import {
  FileText,
  Loader2,
  MonitorOff,
  RotateCcw,
  Save,
} from 'lucide-react';
import { usePortfolioData } from '../../../context/PortfolioDataContext';
import { useSession } from '../../../context/SessionContext';
import { useWindowManager } from '../../../context/WindowManagerContext';
import {
  cleanupReplacedMediaUrl,
  updateSiteConfig,
} from '../../../lib/adminApi';
import {
  validateSiteConfigMediaDraft,
  type SiteConfigMediaDraft,
} from '../../../lib/adminCms';
import {
  DEFAULT_BOOT_LOGO_URL,
  DEFAULT_WALLPAPER_URL,
} from '../../../lib/defaults';
import { inferScreensaverType } from '../../../lib/format';
import type { ScreensaverType, SiteConfig } from '../../../types/database';
import {
  AdminStatusBanner,
  type StatusBannerMessage,
} from './AdminStatusBanner';
import { MediaUploadField } from './MediaUploadField';

const SCREENSAVER_TYPES: ReadonlyArray<{
  id: ScreensaverType;
  label: string;
}> = [
  { id: 'image', label: 'Image' },
  { id: 'gif', label: 'GIF' },
  { id: 'video', label: 'Video' },
];

function configToMediaDraft(config: SiteConfig): SiteConfigMediaDraft {
  return {
    wallpaper_url: config.wallpaper_url ?? '',
    boot_logo_url: config.boot_logo_url ?? '',
    screensaver_url: config.screensaver_url ?? '',
    screensaver_type: config.screensaver_type ?? 'image',
    resume_url: config.resume_url ?? '',
    resume_filename: config.resume_filename || 'Resume.pdf',
  };
}

export function BrandingMediaSection() {
  const { siteConfig, refreshData } = usePortfolioData();
  const { sleep } = useSession();
  const { openApp } = useWindowManager();

  const [draft, setDraft] = useState<SiteConfigMediaDraft>(() =>
    configToMediaDraft(siteConfig)
  );
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [banner, setBanner] = useState<StatusBannerMessage | null>(null);

  useEffect(() => {
    setDraft(configToMediaDraft(siteConfig));
  }, [siteConfig]);

  const isDirty = useMemo(() => {
    const baseline = configToMediaDraft(siteConfig);
    return (
      draft.wallpaper_url !== baseline.wallpaper_url ||
      draft.boot_logo_url !== baseline.boot_logo_url ||
      draft.screensaver_url !== baseline.screensaver_url ||
      draft.screensaver_type !== baseline.screensaver_type ||
      draft.resume_url !== baseline.resume_url ||
      draft.resume_filename !== baseline.resume_filename
    );
  }, [draft, siteConfig]);

  const handleDiscard = () => {
    const baseline = configToMediaDraft(siteConfig);
    // Clean up any unsaved temporary uploads before reverting
    void cleanupReplacedMediaUrl(draft.wallpaper_url, baseline.wallpaper_url);
    void cleanupReplacedMediaUrl(draft.boot_logo_url, baseline.boot_logo_url);
    void cleanupReplacedMediaUrl(
      draft.screensaver_url,
      baseline.screensaver_url
    );
    void cleanupReplacedMediaUrl(draft.resume_url, baseline.resume_url);

    setDraft(baseline);
    setFieldErrors({});
    setBanner(null);
  };

  const handleSave = async () => {
    setBanner(null);
    const validation = validateSiteConfigMediaDraft(draft);
    if (!validation.ok) {
      setFieldErrors(validation.errors);
      setBanner({
        tone: 'error',
        text: 'Please fix the highlighted URLs before saving.',
      });
      return;
    }

    setFieldErrors({});
    setSaving(true);
    const result = await updateSiteConfig(validation.value);
    setSaving(false);

    if (!result.ok) {
      setBanner({ tone: 'error', text: result.error });
      return;
    }

    await Promise.all([
      cleanupReplacedMediaUrl(
        siteConfig.wallpaper_url,
        validation.value.wallpaper_url
      ),
      cleanupReplacedMediaUrl(
        siteConfig.boot_logo_url,
        validation.value.boot_logo_url
      ),
      cleanupReplacedMediaUrl(
        siteConfig.screensaver_url,
        validation.value.screensaver_url
      ),
      cleanupReplacedMediaUrl(
        siteConfig.resume_url,
        validation.value.resume_url
      ),
    ]);

    await refreshData();
    setBanner({
      tone: 'success',
      text: 'Branding, desktop media, and resume settings saved live.',
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold tracking-tight">
            Branding & Media
          </h2>
          <p
            className="mt-0.5 text-xs"
            style={{ color: 'var(--adw-fg-secondary)' }}
          >
            Upload wallpaper, boot splash logo, screensaver media, and Resume PDF to{' '}
            <code className="font-mono">portfolio-media</code>.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {isDirty && (
            <button
              type="button"
              disabled={saving}
              onClick={handleDiscard}
              className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-medium"
              style={{
                backgroundColor: 'var(--adw-pill-bg)',
                color: 'var(--adw-fg-secondary)',
              }}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Discard</span>
            </button>
          )}
          <button
            type="button"
            disabled={saving || !isDirty}
            onClick={() => void handleSave()}
            className="inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition-opacity hover:opacity-90 disabled:opacity-45"
            style={{
              backgroundColor: 'var(--adw-accent)',
              color: 'var(--adw-accent-fg)',
            }}
          >
            {saving ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Save className="h-3.5 w-3.5" />
            )}
            <span>{saving ? 'Saving…' : 'Save Changes'}</span>
          </button>
        </div>
      </div>

      <AdminStatusBanner banner={banner} onDismiss={() => setBanner(null)} />

      {/* Wallpaper & Boot Logo */}
      <div className="grid grid-cols-1 gap-4 @xl:grid-cols-2">
        <MediaUploadField
          label="Desktop Wallpaper"
          description="Full-screen GNOME background behind desktop windows & GDM lockscreen."
          value={draft.wallpaper_url}
          onChange={(nextUrl) =>
            setDraft((prev) => ({ ...prev, wallpaper_url: nextUrl }))
          }
          category="image"
          folder="wallpapers"
          accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml,image/avif"
          previewVariant="landscape"
          defaultResetUrl={DEFAULT_WALLPAPER_URL}
          resetLabel="Default SVG"
          error={fieldErrors.wallpaper_url}
          committedUrl={siteConfig.wallpaper_url}
        />

        <MediaUploadField
          label="Plymouth Boot Splash Logo"
          description="Centered emblem displayed during startup and after Power On."
          value={draft.boot_logo_url}
          onChange={(nextUrl) =>
            setDraft((prev) => ({ ...prev, boot_logo_url: nextUrl }))
          }
          category="image"
          folder="branding"
          accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml,image/avif"
          previewVariant="logo-dark"
          defaultResetUrl={DEFAULT_BOOT_LOGO_URL}
          resetLabel="Default Logo"
          error={fieldErrors.boot_logo_url}
          committedUrl={siteConfig.boot_logo_url}
        />
      </div>

      {/* Screensaver */}
      <div className="space-y-2">
        <MediaUploadField
          label="Screensaver Media"
          description="Supports static images, animated GIFs, or muted looping MP4 / WebM videos."
          value={draft.screensaver_url}
          onChange={(nextUrl, file) => {
            const inferred = file
              ? inferScreensaverType(file.type || file.name)
              : nextUrl
                ? inferScreensaverType(nextUrl)
                : draft.screensaver_type;
            setDraft((prev) => ({
              ...prev,
              screensaver_url: nextUrl,
              screensaver_type: inferred,
            }));
          }}
          category="screensaver"
          folder="screensavers"
          accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml,image/avif,video/mp4,video/webm"
          previewVariant="screensaver"
          screensaverType={draft.screensaver_type}
          error={fieldErrors.screensaver_url}
          committedUrl={siteConfig.screensaver_url}
        />

        <div className="adw-surface flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold">Screensaver Type</span>
            <div
              className="inline-flex rounded-full p-0.5"
              style={{ backgroundColor: 'var(--adw-pill-bg)' }}
            >
              {SCREENSAVER_TYPES.map((item) => {
                const active = draft.screensaver_type === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() =>
                      setDraft((prev) => ({
                        ...prev,
                        screensaver_type: item.id,
                      }))
                    }
                    className="rounded-full px-3 py-1 text-[11px] font-medium transition-colors"
                    style={{
                      backgroundColor: active
                        ? 'var(--adw-accent)'
                        : 'transparent',
                      color: active
                        ? 'var(--adw-accent-fg)'
                        : 'var(--adw-fg-secondary)',
                    }}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            onClick={() => sleep()}
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-medium"
            style={{
              backgroundColor: 'var(--adw-pill-bg)',
              color: 'var(--adw-fg)',
            }}
          >
            <MonitorOff className="h-3.5 w-3.5" />
            <span>Preview Sleep Mode</span>
          </button>
        </div>
      </div>

      {/* Resume / CV Document */}
      <div className="space-y-2">
        <MediaUploadField
          label="Resume / CV Document (PDF)"
          description="Displayed inside the Documents app with native preview and download controls."
          value={draft.resume_url}
          onChange={(nextUrl, file) => {
            setDraft((prev) => ({
              ...prev,
              resume_url: nextUrl,
              resume_filename:
                file?.name && file.name.toLowerCase().endsWith('.pdf')
                  ? file.name
                  : prev.resume_filename,
            }));
          }}
          category="document"
          folder="resumes"
          accept="application/pdf,.pdf"
          previewVariant="document"
          error={fieldErrors.resume_url}
          committedUrl={siteConfig.resume_url}
        />

        <div className="adw-surface flex flex-wrap items-end justify-between gap-3 rounded-2xl p-4">
          <label className="min-w-[200px] flex-1 space-y-1.5">
            <span className="text-xs font-semibold">Display Filename</span>
            <input
              type="text"
              value={draft.resume_filename}
              onChange={(event) =>
                setDraft((prev) => ({
                  ...prev,
                  resume_filename: event.target.value,
                }))
              }
              placeholder="Resume.pdf"
              className="adw-input w-full rounded-xl px-3 py-2 font-mono text-xs"
            />
          </label>

          <button
            type="button"
            onClick={() => openApp('documents')}
            className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-medium"
            style={{
              backgroundColor: 'var(--adw-pill-bg)',
              color: 'var(--adw-fg)',
            }}
          >
            <FileText className="h-3.5 w-3.5" />
            <span>Open Documents</span>
          </button>
        </div>
      </div>
    </div>
  );
}
