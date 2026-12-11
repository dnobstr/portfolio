import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import {
  Eye,
  FileText,
  FileUp,
  Loader2,
  Pencil,
  Plus,
  RotateCcw,
  Save,
  User,
  X,
} from 'lucide-react';
import { usePortfolioData } from '../../../context/PortfolioDataContext';
import { useWindowManager } from '../../../context/WindowManagerContext';
import {
  cleanupReplacedMediaUrl,
  updateSiteConfig,
} from '../../../lib/adminApi';
import {
  parseTechStackInput,
  validateSiteConfigProfileDraft,
  type SiteConfigProfileDraft,
} from '../../../lib/adminCms';
import { validateUploadFile } from '../../../lib/format';
import {
  computeDocumentStats,
  getProfileInitials,
} from '../../../lib/textDocument';
import type { SiteConfig } from '../../../types/database';
import { MarkdownRenderer } from '../MarkdownRenderer';
import {
  AdminStatusBanner,
  type StatusBannerMessage,
} from './AdminStatusBanner';
import { MediaUploadField } from './MediaUploadField';

function configToProfileDraft(config: SiteConfig): SiteConfigProfileDraft {
  return {
    profile_name: config.profile_name,
    profile_title: config.profile_title,
    profile_bio: config.profile_bio,
    profile_avatar_url: config.profile_avatar_url ?? '',
    tech_stack: [...config.tech_stack],
    social_links: {
      github: config.social_links.github ?? '',
      linkedin: config.social_links.linkedin ?? '',
      website: config.social_links.website ?? '',
      email: config.social_links.email ?? '',
    },
    readme_content: config.readme_content,
  };
}

export function ProfileReadmeSection() {
  const { siteConfig, refreshData } = usePortfolioData();
  const { openApp } = useWindowManager();

  const [draft, setDraft] = useState<SiteConfigProfileDraft>(() =>
    configToProfileDraft(siteConfig)
  );
  const [techInput, setTechInput] = useState('');
  const [readmeTab, setReadmeTab] = useState<'write' | 'preview'>('write');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [banner, setBanner] = useState<StatusBannerMessage | null>(null);

  const readmeFileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setDraft(configToProfileDraft(siteConfig));
  }, [siteConfig]);

  const isDirty = useMemo(() => {
    const baseline = configToProfileDraft(siteConfig);
    return JSON.stringify(draft) !== JSON.stringify(baseline);
  }, [draft, siteConfig]);

  const readmeStats = useMemo(
    () => computeDocumentStats(draft.readme_content),
    [draft.readme_content]
  );

  const initials = getProfileInitials(draft.profile_name);

  const handleAddTechTags = () => {
    if (!techInput.trim()) return;
    setDraft((prev) => ({
      ...prev,
      tech_stack: parseTechStackInput(techInput, prev.tech_stack),
    }));
    setTechInput('');
  };

  const handleTechKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter' || event.key === ',') {
      event.preventDefault();
      handleAddTechTags();
    }
  };

  const handleRemoveTech = (tag: string) => {
    setDraft((prev) => ({
      ...prev,
      tech_stack: prev.tech_stack.filter((item) => item !== tag),
    }));
  };

  const handleImportReadme = async () => {
    const file = readmeFileRef.current?.files?.[0];
    if (!file) return;
    if (readmeFileRef.current) readmeFileRef.current.value = '';

    const check = validateUploadFile(file, 'markdown');
    if (!check.ok) {
      setBanner({ tone: 'error', text: check.error });
      return;
    }

    try {
      const content = await file.text();
      setDraft((prev) => ({ ...prev, readme_content: content }));
      setBanner({
        tone: 'info',
        text: `Loaded ${file.name} into readme.txt draft.`,
      });
    } catch {
      setBanner({
        tone: 'error',
        text: 'Could not read the selected file.',
      });
    }
  };

  const handleDiscard = () => {
    const baseline = configToProfileDraft(siteConfig);
    void cleanupReplacedMediaUrl(
      draft.profile_avatar_url,
      baseline.profile_avatar_url
    );
    setDraft(baseline);
    setTechInput('');
    setFieldErrors({});
    setBanner(null);
  };

  const handleSave = async () => {
    setBanner(null);

    // Flush any pending tech tag text the user typed without pressing Enter
    const nextDraft: SiteConfigProfileDraft = techInput.trim()
      ? {
          ...draft,
          tech_stack: parseTechStackInput(techInput, draft.tech_stack),
        }
      : draft;

    const validation = validateSiteConfigProfileDraft(nextDraft);
    if (!validation.ok) {
      setFieldErrors(validation.errors);
      setBanner({
        tone: 'error',
        text: 'Please fix the highlighted fields before saving.',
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

    setTechInput('');
    await cleanupReplacedMediaUrl(
      siteConfig.profile_avatar_url,
      validation.value.profile_avatar_url
    );
    await refreshData();
    setBanner({
      tone: 'success',
      text: 'Profile, links, and readme.txt saved live.',
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold tracking-tight">
            Profile & readme.txt
          </h2>
          <p
            className="mt-0.5 text-xs"
            style={{ color: 'var(--adw-fg-secondary)' }}
          >
            Edit your About Me identity, core stack, social links, and first-visit welcome guide.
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
            disabled={saving || (!isDirty && !techInput.trim())}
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

      {/* Avatar Upload */}
      <MediaUploadField
        label="Profile Avatar"
        description="Shown in the User (About Me) app hero. Leave blank to show initials automatically."
        value={draft.profile_avatar_url}
        onChange={(nextUrl) =>
          setDraft((prev) => ({ ...prev, profile_avatar_url: nextUrl }))
        }
        category="image"
        folder="avatars"
        accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml,image/avif"
        previewVariant="avatar"
        initialsFallback={initials}
        error={fieldErrors.profile_avatar_url}
        committedUrl={siteConfig.profile_avatar_url}
      />

      {/* Profile Identity */}
      <section className="adw-surface space-y-3.5 rounded-2xl p-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-semibold">Identity & Bio</h3>
          <button
            type="button"
            onClick={() => openApp('about')}
            className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium"
            style={{
              backgroundColor: 'var(--adw-pill-bg)',
              color: 'var(--adw-fg)',
            }}
          >
            <User className="h-3 w-3" />
            <span>Open About Me</span>
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 @lg:grid-cols-2">
          <label className="block space-y-1.5">
            <span className="text-xs font-semibold">Display Name *</span>
            <input
              type="text"
              value={draft.profile_name}
              onChange={(event) =>
                setDraft((prev) => ({
                  ...prev,
                  profile_name: event.target.value,
                }))
              }
              className="adw-input w-full rounded-xl px-3 py-2 text-xs"
            />
            {fieldErrors.profile_name && (
              <span
                className="block text-[11px]"
                style={{ color: 'var(--adw-destructive)' }}
              >
                {fieldErrors.profile_name}
              </span>
            )}
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-semibold">Headline / Role</span>
            <input
              type="text"
              value={draft.profile_title}
              onChange={(event) =>
                setDraft((prev) => ({
                  ...prev,
                  profile_title: event.target.value,
                }))
              }
              className="adw-input w-full rounded-xl px-3 py-2 text-xs"
            />
          </label>
        </div>

        <label className="block space-y-1.5">
          <span className="text-xs font-semibold">Bio</span>
          <textarea
            rows={4}
            value={draft.profile_bio}
            onChange={(event) =>
              setDraft((prev) => ({ ...prev, profile_bio: event.target.value }))
            }
            className="adw-input w-full resize-y rounded-xl px-3 py-2 text-xs leading-relaxed"
          />
        </label>
      </section>

      {/* Core Tech Stack */}
      <section className="adw-surface space-y-3 rounded-2xl p-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-semibold">Core Tech Stack</h3>
          <span
            className="tabular-nums text-[11px]"
            style={{ color: 'var(--adw-fg-muted)' }}
          >
            {draft.tech_stack.length} items
          </span>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {draft.tech_stack.map((tech) => (
            <span
              key={tech}
              className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium"
              style={{
                backgroundColor: 'var(--adw-pill-bg)',
                border: '1px solid var(--adw-border)',
              }}
            >
              <span>{tech}</span>
              <button
                type="button"
                onClick={() => handleRemoveTech(tech)}
                aria-label={`Remove ${tech}`}
                className="flex h-4 w-4 items-center justify-center rounded-full hover:bg-black/10 dark:hover:bg-white/10"
                style={{ color: 'var(--adw-fg-muted)' }}
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
          {draft.tech_stack.length === 0 && (
            <span className="text-xs" style={{ color: 'var(--adw-fg-muted)' }}>
              No technologies added yet.
            </span>
          )}
        </div>

        <div className="flex gap-2">
          <input
            type="text"
            value={techInput}
            onChange={(event) => setTechInput(event.target.value)}
            onKeyDown={handleTechKeyDown}
            placeholder="Add technologies (press Enter or separate with commas)"
            aria-label="Add tech stack items"
            className="adw-input min-w-0 flex-1 rounded-xl px-3 py-2 text-xs"
          />
          <button
            type="button"
            onClick={handleAddTechTags}
            className="inline-flex shrink-0 items-center gap-1 rounded-xl px-3 py-2 text-xs font-medium"
            style={{
              backgroundColor: 'var(--adw-pill-bg)',
              color: 'var(--adw-fg)',
            }}
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add</span>
          </button>
        </div>
      </section>

      {/* Social & Contact Links */}
      <section className="adw-surface space-y-3 rounded-2xl p-4">
        <h3 className="text-xs font-semibold">Contact & Social Links</h3>
        <div className="grid grid-cols-1 gap-3 @lg:grid-cols-2">
          <label className="block space-y-1">
            <span className="text-xs font-medium">GitHub URL</span>
            <input
              type="url"
              value={draft.social_links.github ?? ''}
              onChange={(event) =>
                setDraft((prev) => ({
                  ...prev,
                  social_links: {
                    ...prev.social_links,
                    github: event.target.value,
                  },
                }))
              }
              placeholder="https://github.com/username"
              className="adw-input w-full rounded-xl px-3 py-2 font-mono text-[11px]"
            />
            {fieldErrors.github && (
              <span
                className="block text-[11px]"
                style={{ color: 'var(--adw-destructive)' }}
              >
                {fieldErrors.github}
              </span>
            )}
          </label>

          <label className="block space-y-1">
            <span className="text-xs font-medium">LinkedIn URL</span>
            <input
              type="url"
              value={draft.social_links.linkedin ?? ''}
              onChange={(event) =>
                setDraft((prev) => ({
                  ...prev,
                  social_links: {
                    ...prev.social_links,
                    linkedin: event.target.value,
                  },
                }))
              }
              placeholder="https://linkedin.com/in/username"
              className="adw-input w-full rounded-xl px-3 py-2 font-mono text-[11px]"
            />
            {fieldErrors.linkedin && (
              <span
                className="block text-[11px]"
                style={{ color: 'var(--adw-destructive)' }}
              >
                {fieldErrors.linkedin}
              </span>
            )}
          </label>

          <label className="block space-y-1">
            <span className="text-xs font-medium">Personal Website URL</span>
            <input
              type="url"
              value={draft.social_links.website ?? ''}
              onChange={(event) =>
                setDraft((prev) => ({
                  ...prev,
                  social_links: {
                    ...prev.social_links,
                    website: event.target.value,
                  },
                }))
              }
              placeholder="https://yourdomain.dev"
              className="adw-input w-full rounded-xl px-3 py-2 font-mono text-[11px]"
            />
            {fieldErrors.website && (
              <span
                className="block text-[11px]"
                style={{ color: 'var(--adw-destructive)' }}
              >
                {fieldErrors.website}
              </span>
            )}
          </label>

          <label className="block space-y-1">
            <span className="text-xs font-medium">Public Contact Email</span>
            <input
              type="email"
              value={draft.social_links.email ?? ''}
              onChange={(event) =>
                setDraft((prev) => ({
                  ...prev,
                  social_links: {
                    ...prev.social_links,
                    email: event.target.value,
                  },
                }))
              }
              placeholder="you@example.com"
              className="adw-input w-full rounded-xl px-3 py-2 font-mono text-[11px]"
            />
            {fieldErrors.email && (
              <span
                className="block text-[11px]"
                style={{ color: 'var(--adw-destructive)' }}
              >
                {fieldErrors.email}
              </span>
            )}
          </label>
        </div>
      </section>

      {/* readme.txt Editor */}
      <section className="adw-surface overflow-hidden rounded-2xl">
        <div
          className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-2.5"
          style={{
            backgroundColor: 'var(--adw-window-bg)',
            borderColor: 'var(--adw-border)',
          }}
        >
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs font-semibold">readme.txt</span>
            <span
              className="tabular-nums rounded-full px-2 py-0.5 font-mono text-[10px]"
              style={{
                backgroundColor: 'var(--adw-pill-bg)',
                color: 'var(--adw-fg-muted)',
              }}
            >
              {readmeStats.lines} lines · {readmeStats.words} words
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <input
              ref={readmeFileRef}
              type="file"
              accept=".md,.markdown,.txt,text/markdown,text/plain"
              onChange={() => void handleImportReadme()}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => readmeFileRef.current?.click()}
              className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium"
              style={{
                backgroundColor: 'var(--adw-pill-bg)',
                color: 'var(--adw-fg)',
              }}
            >
              <FileUp className="h-3 w-3" />
              <span>Import</span>
            </button>

            <button
              type="button"
              onClick={() => openApp('text-editor')}
              className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium"
              style={{
                backgroundColor: 'var(--adw-pill-bg)',
                color: 'var(--adw-fg)',
              }}
            >
              <FileText className="h-3 w-3" />
              <span>Open Editor</span>
            </button>

            <div
              className="inline-flex rounded-full p-0.5"
              style={{ backgroundColor: 'var(--adw-pill-bg)' }}
            >
              <button
                type="button"
                onClick={() => setReadmeTab('write')}
                className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium"
                style={{
                  backgroundColor:
                    readmeTab === 'write' ? 'var(--adw-accent)' : 'transparent',
                  color:
                    readmeTab === 'write'
                      ? 'var(--adw-accent-fg)'
                      : 'var(--adw-fg-secondary)',
                }}
              >
                <Pencil className="h-3 w-3" />
                <span>Write</span>
              </button>
              <button
                type="button"
                onClick={() => setReadmeTab('preview')}
                className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium"
                style={{
                  backgroundColor:
                    readmeTab === 'preview'
                      ? 'var(--adw-accent)'
                      : 'transparent',
                  color:
                    readmeTab === 'preview'
                      ? 'var(--adw-accent-fg)'
                      : 'var(--adw-fg-secondary)',
                }}
              >
                <Eye className="h-3 w-3" />
                <span>Preview</span>
              </button>
            </div>
          </div>
        </div>

        {readmeTab === 'write' ? (
          <div className="p-3">
            <textarea
              rows={11}
              value={draft.readme_content}
              onChange={(event) =>
                setDraft((prev) => ({
                  ...prev,
                  readme_content: event.target.value,
                }))
              }
              aria-label="readme.txt Markdown content"
              className="adw-input w-full resize-y rounded-xl p-3 font-mono text-xs leading-relaxed"
            />
          </div>
        ) : (
          <div className="max-h-[360px] overflow-y-auto p-4">
            <MarkdownRenderer content={draft.readme_content} />
          </div>
        )}
      </section>
    </div>
  );
}
