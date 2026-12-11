import { useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Check,
  Columns2,
  Eye,
  ExternalLink,
  FileUp,
  FolderKanban,
  ImagePlus,
  Loader2,
  Pencil,
  Plus,
  Save,
  Search,
  Sparkles,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { usePortfolioData } from '../../../context/PortfolioDataContext';
import { useWindowManager } from '../../../context/WindowManagerContext';
import {
  cleanupReplacedMediaUrl,
  createProject,
  deleteProject,
  reorderProjects,
  seedStarterProjects,
  updateProject,
  uploadPortfolioMedia,
} from '../../../lib/adminApi';
import {
  computeReorderUpdates,
  projectToInsert,
  validateProjectDraft,
  type ProjectDraft,
} from '../../../lib/adminCms';
import { DEFAULT_PROJECTS } from '../../../lib/defaults';
import { sanitizeExternalUrl, validateUploadFile } from '../../../lib/format';
import { estimateReadingTimeMinutes } from '../../../lib/projectsCatalog';
import type { Project } from '../../../types/database';
import { MarkdownRenderer } from '../MarkdownRenderer';
import {
  AdminStatusBanner,
  type StatusBannerMessage,
} from './AdminStatusBanner';
import { MediaUploadField } from './MediaUploadField';

type EditorTab = 'write' | 'preview' | 'split';

const SUGGESTED_CATEGORIES = [
  'Web Apps',
  'Systems & UI',
  'Developer Tools',
  'Cloud & DevOps',
  'Mobile',
];

function createEmptyDraft(nextSortOrder: number): ProjectDraft {
  return {
    title: '',
    short_description: '',
    markdown_content: `## Overview\n\nDescribe the problem, architecture, and impact of this project.\n\n### Highlights\n\n- Key decision or milestone\n- Measurable result\n`,
    thumbnail_url: '',
    link: '',
    category: 'Web Apps',
    is_featured: false,
    sort_order: nextSortOrder,
  };
}

function projectToDraft(project: Project): ProjectDraft {
  return {
    title: project.title,
    short_description: project.short_description,
    markdown_content: project.markdown_content,
    thumbnail_url: project.thumbnail_url ?? '',
    link: project.link ?? '',
    category: project.category || 'Web Apps',
    is_featured: project.is_featured,
    sort_order: project.sort_order,
  };
}

export function ProjectsSection() {
  const { liveProjects, refreshData } = usePortfolioData();
  const { openApp } = useWindowManager();

  const [mode, setMode] = useState<'list' | 'edit'>('list');
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [draft, setDraft] = useState<ProjectDraft>(() => createEmptyDraft(0));
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [editorTab, setEditorTab] = useState<EditorTab>('write');

  const [searchQuery, setSearchQuery] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [insertingImage, setInsertingImage] = useState(false);
  const [banner, setBanner] = useState<StatusBannerMessage | null>(null);

  const mdFileInputRef = useRef<HTMLInputElement | null>(null);
  const inlineImageInputRef = useRef<HTMLInputElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const existingCategories = useMemo(() => {
    const set = new Set<string>(SUGGESTED_CATEGORIES);
    for (const p of liveProjects) {
      const cat = p.category.trim();
      if (cat && cat.toLowerCase() !== 'featured') {
        set.add(cat);
      }
    }
    return Array.from(set);
  }, [liveProjects]);

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return liveProjects;
    return liveProjects.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.short_description.toLowerCase().includes(q)
    );
  }, [liveProjects, searchQuery]);

  const isSearching = searchQuery.trim().length > 0;

  const openCreateEditor = () => {
    setBanner(null);
    setFieldErrors({});
    setEditingProject(null);
    setDraft(createEmptyDraft(liveProjects.length));
    setEditorTab('write');
    setMode('edit');
  };

  const openEditEditor = (project: Project) => {
    setBanner(null);
    setFieldErrors({});
    setEditingProject(project);
    setDraft(projectToDraft(project));
    setEditorTab('write');
    setMode('edit');
  };

  const handleCancelEditor = () => {
    // If the user uploaded a brand new temporary thumbnail and discarded the form, clean it up.
    if (
      draft.thumbnail_url &&
      draft.thumbnail_url !== (editingProject?.thumbnail_url ?? '')
    ) {
      void cleanupReplacedMediaUrl(
        draft.thumbnail_url,
        editingProject?.thumbnail_url ?? null
      );
    }
    setFieldErrors({});
    setMode('list');
    setEditingProject(null);
  };

  const handleSaveProject = async () => {
    setBanner(null);
    const validation = validateProjectDraft(draft);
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

    if (editingProject) {
      const result = await updateProject(editingProject.id, validation.value);
      setSaving(false);
      if (!result.ok) {
        setBanner({ tone: 'error', text: result.error });
        return;
      }

      await cleanupReplacedMediaUrl(
        editingProject.thumbnail_url,
        validation.value.thumbnail_url
      );
      await refreshData();
      setMode('list');
      setEditingProject(null);
      setBanner({
        tone: 'success',
        text: `Updated "${result.data.title}".`,
      });
      return;
    }

    const result = await createProject(validation.value);
    setSaving(false);
    if (!result.ok) {
      setBanner({ tone: 'error', text: result.error });
      return;
    }

    await refreshData();
    setMode('list');
    setBanner({
      tone: 'success',
      text: `Published "${result.data.title}".`,
    });
  };

  const handleToggleFeatured = async (project: Project) => {
    setBusyId(project.id);
    setBanner(null);
    const result = await updateProject(project.id, {
      is_featured: !project.is_featured,
    });
    setBusyId(null);

    if (!result.ok) {
      setBanner({ tone: 'error', text: result.error });
      return;
    }

    await refreshData();
  };

  const handleMoveProject = async (fromIndex: number, toIndex: number) => {
    const patches = computeReorderUpdates(liveProjects, fromIndex, toIndex);
    if (patches.length === 0) return;

    const movingId = liveProjects[fromIndex]?.id ?? null;
    setBusyId(movingId);
    setBanner(null);
    const result = await reorderProjects(patches);
    setBusyId(null);

    if (!result.ok) {
      setBanner({ tone: 'error', text: result.error });
      return;
    }

    await refreshData();
  };

  const handleDeleteProject = async (project: Project) => {
    setBusyId(project.id);
    setBanner(null);
    const result = await deleteProject(project.id);
    setBusyId(null);

    if (!result.ok) {
      setBanner({ tone: 'error', text: result.error });
      return;
    }

    await cleanupReplacedMediaUrl(project.thumbnail_url, null);
    setConfirmDeleteId(null);
    await refreshData();
    setBanner({
      tone: 'success',
      text: `Deleted "${project.title}".`,
    });
  };

  const handleSeedStarters = async () => {
    setSeeding(true);
    setBanner(null);
    const inserts = DEFAULT_PROJECTS.map(projectToInsert);
    const result = await seedStarterProjects(inserts);
    setSeeding(false);

    if (!result.ok) {
      setBanner({ tone: 'error', text: result.error });
      return;
    }

    await refreshData();
    setBanner({
      tone: 'success',
      text: `Seeded ${result.data.length} starter projects into Supabase.`,
    });
  };

  const handleImportMarkdownFile = async () => {
    const file = mdFileInputRef.current?.files?.[0];
    if (!file) return;
    if (mdFileInputRef.current) mdFileInputRef.current.value = '';

    const check = validateUploadFile(file, 'markdown');
    if (!check.ok) {
      setBanner({ tone: 'error', text: check.error });
      return;
    }

    try {
      const text = await file.text();
      setDraft((prev) => ({ ...prev, markdown_content: text }));
      setBanner({
        tone: 'info',
        text: `Imported Markdown from ${file.name}.`,
      });
    } catch {
      setBanner({
        tone: 'error',
        text: 'Could not read the selected Markdown file.',
      });
    }
  };

  const handleInsertInlineImage = async () => {
    const file = inlineImageInputRef.current?.files?.[0];
    if (!file) return;
    if (inlineImageInputRef.current) inlineImageInputRef.current.value = '';

    setInsertingImage(true);
    setBanner(null);
    const result = await uploadPortfolioMedia(file, 'image', 'projects');
    setInsertingImage(false);

    if (!result.ok) {
      setBanner({ tone: 'error', text: result.error });
      return;
    }

    const alt = file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ');
    const snippet = `\n![${alt}](${result.data.publicUrl})\n`;

    const textarea = textareaRef.current;
    if (textarea) {
      const start = textarea.selectionStart ?? draft.markdown_content.length;
      const end = textarea.selectionEnd ?? start;
      setDraft((prev) => ({
        ...prev,
        markdown_content:
          prev.markdown_content.slice(0, start) +
          snippet +
          prev.markdown_content.slice(end),
      }));
    } else {
      setDraft((prev) => ({
        ...prev,
        markdown_content: prev.markdown_content + snippet,
      }));
    }

    setBanner({
      tone: 'success',
      text: `Uploaded ${file.name} and inserted Markdown image link.`,
    });
  };

  if (mode === 'edit') {
    const readingMinutes = estimateReadingTimeMinutes(draft.markdown_content);

    return (
      <div className="space-y-4">
        {/* Editor Header Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={handleCancelEditor}
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-colors"
              style={{
                backgroundColor: 'var(--adw-pill-bg)',
                color: 'var(--adw-fg)',
              }}
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Projects</span>
            </button>
            <h2 className="text-sm font-semibold tracking-tight">
              {editingProject ? `Edit: ${editingProject.title}` : 'New Project'}
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCancelEditor}
              disabled={saving}
              className="rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors"
              style={{
                backgroundColor: 'var(--adw-pill-bg)',
                color: 'var(--adw-fg-secondary)',
              }}
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleSaveProject()}
              className="inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition-opacity hover:opacity-90 disabled:opacity-50"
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
              <span>{saving ? 'Saving…' : 'Save Project'}</span>
            </button>
          </div>
        </div>

        <AdminStatusBanner banner={banner} onDismiss={() => setBanner(null)} />

        {/* Core Metadata Card */}
        <section className="adw-surface space-y-4 rounded-2xl p-4">
          <div className="grid grid-cols-1 gap-3.5 @lg:grid-cols-2">
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold">Title *</span>
              <input
                type="text"
                value={draft.title}
                onChange={(event) =>
                  setDraft((prev) => ({ ...prev, title: event.target.value }))
                }
                placeholder="e.g. Adwaita Desktop Portfolio"
                className="adw-input w-full rounded-xl px-3 py-2 text-xs"
              />
              {fieldErrors.title && (
                <span
                  className="block text-[11px]"
                  style={{ color: 'var(--adw-destructive)' }}
                >
                  {fieldErrors.title}
                </span>
              )}
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-semibold">Category</span>
              <input
                type="text"
                value={draft.category}
                onChange={(event) =>
                  setDraft((prev) => ({
                    ...prev,
                    category: event.target.value,
                  }))
                }
                placeholder="e.g. Systems & UI"
                className="adw-input w-full rounded-xl px-3 py-2 text-xs"
              />
              <div className="flex flex-wrap gap-1 pt-0.5">
                {existingCategories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() =>
                      setDraft((prev) => ({ ...prev, category: cat }))
                    }
                    className="rounded-full px-2 py-0.5 text-[10px] font-medium transition-colors"
                    style={{
                      backgroundColor:
                        draft.category.trim().toLowerCase() ===
                        cat.toLowerCase()
                          ? 'var(--adw-accent-soft)'
                          : 'var(--adw-pill-bg)',
                      color:
                        draft.category.trim().toLowerCase() ===
                        cat.toLowerCase()
                          ? 'var(--adw-accent)'
                          : 'var(--adw-fg-muted)',
                    }}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </label>
          </div>

          <label className="block space-y-1.5">
            <span className="text-xs font-semibold">Short Description</span>
            <textarea
              rows={2}
              value={draft.short_description}
              onChange={(event) =>
                setDraft((prev) => ({
                  ...prev,
                  short_description: event.target.value,
                }))
              }
              placeholder="Concise summary displayed on the Projects gallery card."
              className="adw-input w-full resize-y rounded-xl px-3 py-2 text-xs leading-relaxed"
            />
          </label>

          <div className="grid grid-cols-1 gap-3.5 @lg:grid-cols-2">
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold">
                External Link (GitHub / Live Demo)
              </span>
              <input
                type="url"
                value={draft.link}
                onChange={(event) =>
                  setDraft((prev) => ({ ...prev, link: event.target.value }))
                }
                placeholder="https://github.com/..."
                className="adw-input w-full rounded-xl px-3 py-2 font-mono text-[11px]"
              />
              {fieldErrors.link && (
                <span
                  className="block text-[11px]"
                  style={{ color: 'var(--adw-destructive)' }}
                >
                  {fieldErrors.link}
                </span>
              )}
            </label>

            <div className="flex items-center justify-between gap-3 rounded-xl px-3.5 py-2.5" style={{ backgroundColor: 'var(--adw-window-bg)', border: '1px solid var(--adw-border)' }}>
              <div>
                <div className="text-xs font-semibold">Featured Project</div>
                <div
                  className="text-[11px]"
                  style={{ color: 'var(--adw-fg-muted)' }}
                >
                  Highlights this project in the Featured sidebar facet & desktop widget.
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={draft.is_featured}
                aria-label="Toggle featured project"
                onClick={() =>
                  setDraft((prev) => ({
                    ...prev,
                    is_featured: !prev.is_featured,
                  }))
                }
                className="relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors"
                style={{
                  backgroundColor: draft.is_featured
                    ? 'var(--adw-accent)'
                    : 'var(--adw-pill-bg)',
                  border: '1px solid var(--adw-border-strong)',
                }}
              >
                <span
                  className={`inline-block h-4 w-4 rounded-full bg-white shadow transition-transform ${
                    draft.is_featured ? 'translate-x-5.5' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
          </div>
        </section>

        {/* Thumbnail Upload */}
        <MediaUploadField
          label="Project Thumbnail"
          description="Cover image shown on the Projects card and case study banner."
          value={draft.thumbnail_url}
          onChange={(nextUrl) =>
            setDraft((prev) => ({ ...prev, thumbnail_url: nextUrl }))
          }
          category="image"
          folder="projects"
          accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml,image/avif"
          previewVariant="landscape"
          error={fieldErrors.thumbnail_url}
          committedUrl={editingProject?.thumbnail_url ?? null}
        />

        {/* Markdown Case Study Editor */}
        <section className="adw-surface overflow-hidden rounded-2xl">
          <div
            className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-2.5"
            style={{
              backgroundColor: 'var(--adw-window-bg)',
              borderColor: 'var(--adw-border)',
            }}
          >
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold">
                Case Study (GFM Markdown)
              </span>
              <span
                className="rounded-full px-2 py-0.5 font-mono text-[10px]"
                style={{
                  backgroundColor: 'var(--adw-pill-bg)',
                  color: 'var(--adw-fg-muted)',
                }}
              >
                ~{readingMinutes} min read
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <input
                ref={mdFileInputRef}
                type="file"
                accept=".md,.markdown,.txt,text/markdown,text/plain"
                onChange={() => void handleImportMarkdownFile()}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => mdFileInputRef.current?.click()}
                className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium"
                style={{
                  backgroundColor: 'var(--adw-pill-bg)',
                  color: 'var(--adw-fg)',
                }}
              >
                <FileUp className="h-3 w-3" />
                <span>Import .md</span>
              </button>

              <input
                ref={inlineImageInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml,image/avif"
                onChange={() => void handleInsertInlineImage()}
                className="hidden"
              />
              <button
                type="button"
                disabled={insertingImage}
                onClick={() => inlineImageInputRef.current?.click()}
                className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium disabled:opacity-50"
                style={{
                  backgroundColor: 'var(--adw-pill-bg)',
                  color: 'var(--adw-fg)',
                }}
              >
                {insertingImage ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : (
                  <ImagePlus className="h-3 w-3" />
                )}
                <span>Insert Image</span>
              </button>

              {/* Mode Switcher */}
              <div
                className="inline-flex rounded-full p-0.5"
                style={{ backgroundColor: 'var(--adw-pill-bg)' }}
              >
                <button
                  type="button"
                  onClick={() => setEditorTab('write')}
                  className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium"
                  style={{
                    backgroundColor:
                      editorTab === 'write'
                        ? 'var(--adw-accent)'
                        : 'transparent',
                    color:
                      editorTab === 'write'
                        ? 'var(--adw-accent-fg)'
                        : 'var(--adw-fg-secondary)',
                  }}
                >
                  <Pencil className="h-3 w-3" />
                  <span>Write</span>
                </button>
                <button
                  type="button"
                  onClick={() => setEditorTab('preview')}
                  className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium"
                  style={{
                    backgroundColor:
                      editorTab === 'preview'
                        ? 'var(--adw-accent)'
                        : 'transparent',
                    color:
                      editorTab === 'preview'
                        ? 'var(--adw-accent-fg)'
                        : 'var(--adw-fg-secondary)',
                  }}
                >
                  <Eye className="h-3 w-3" />
                  <span>Preview</span>
                </button>
                <button
                  type="button"
                  onClick={() => setEditorTab('split')}
                  className="hidden items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium @3xl:inline-flex"
                  style={{
                    backgroundColor:
                      editorTab === 'split'
                        ? 'var(--adw-accent)'
                        : 'transparent',
                    color:
                      editorTab === 'split'
                        ? 'var(--adw-accent-fg)'
                        : 'var(--adw-fg-secondary)',
                  }}
                >
                  <Columns2 className="h-3 w-3" />
                  <span>Split</span>
                </button>
              </div>
            </div>
          </div>

          <div
            className={
              editorTab === 'split'
                ? 'grid grid-cols-1 divide-y @3xl:grid-cols-2 @3xl:divide-x @3xl:divide-y-0'
                : ''
            }
            style={{ borderColor: 'var(--adw-border)' }}
          >
            {(editorTab === 'write' || editorTab === 'split') && (
              <div className="p-3">
                <textarea
                  ref={textareaRef}
                  rows={14}
                  value={draft.markdown_content}
                  onChange={(event) =>
                    setDraft((prev) => ({
                      ...prev,
                      markdown_content: event.target.value,
                    }))
                  }
                  placeholder="Write your full GitHub Flavored Markdown case study..."
                  aria-label="Project Markdown content"
                  className="adw-input h-full min-h-[280px] w-full resize-y rounded-xl p-3 font-mono text-xs leading-relaxed"
                />
              </div>
            )}

            {(editorTab === 'preview' || editorTab === 'split') && (
              <div className="max-h-[420px] overflow-y-auto p-4">
                {draft.markdown_content.trim() ? (
                  <MarkdownRenderer content={draft.markdown_content} />
                ) : (
                  <p
                    className="text-xs italic"
                    style={{ color: 'var(--adw-fg-muted)' }}
                  >
                    Nothing to preview yet.
                  </p>
                )}
              </div>
            )}
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold tracking-tight">Projects</h2>
          <p
            className="mt-0.5 text-xs"
            style={{ color: 'var(--adw-fg-secondary)' }}
          >
            Create, reorder, feature, and publish Markdown case studies.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateEditor}
          className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold transition-opacity hover:opacity-90"
          style={{
            backgroundColor: 'var(--adw-accent)',
            color: 'var(--adw-accent-fg)',
          }}
        >
          <Plus className="h-3.5 w-3.5" />
          <span>New Project</span>
        </button>
      </div>

      <AdminStatusBanner banner={banner} onDismiss={() => setBanner(null)} />

      {/* Empty Database State */}
      {liveProjects.length === 0 ? (
        <div className="adw-surface flex flex-col items-center rounded-2xl p-6 text-center @md:p-8">
          <span
            className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl"
            style={{
              backgroundColor: 'var(--adw-accent-soft)',
              color: 'var(--adw-accent)',
            }}
          >
            <FolderKanban className="h-6 w-6" />
          </span>
          <h3 className="text-sm font-semibold">
            No Live Projects in Supabase Yet
          </h3>
          <p
            className="mt-1.5 max-w-md text-xs leading-relaxed"
            style={{ color: 'var(--adw-fg-secondary)' }}
          >
            Visitors currently see the built-in starter demos until you publish
            your first project to <code className="font-mono">public.projects</code>.
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <button
              type="button"
              onClick={openCreateEditor}
              className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition-opacity hover:opacity-90"
              style={{
                backgroundColor: 'var(--adw-accent)',
                color: 'var(--adw-accent-fg)',
              }}
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Create First Project</span>
            </button>
            <button
              type="button"
              disabled={seeding}
              onClick={() => void handleSeedStarters()}
              className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-medium disabled:opacity-50"
              style={{
                backgroundColor: 'var(--adw-pill-bg)',
                color: 'var(--adw-fg)',
              }}
            >
              {seeding ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Sparkles className="h-3.5 w-3.5" />
              )}
              <span>
                {seeding
                  ? 'Seeding…'
                  : `Seed ${DEFAULT_PROJECTS.length} Starter Projects`}
              </span>
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* Search Bar */}
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 h-3.5 w-3.5 -translate-y-1/2"
              style={{ color: 'var(--adw-fg-muted)' }}
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Filter projects by title, category, or summary..."
              aria-label="Filter projects"
              className="adw-input w-full rounded-xl py-2 pr-3 pl-9 text-xs"
            />
          </div>

          {/* Project Rows */}
          <div
            className="adw-surface divide-y overflow-hidden rounded-2xl"
            style={{ borderColor: 'var(--adw-border)' }}
          >
            {filteredProjects.length === 0 ? (
              <div
                className="p-6 text-center text-xs"
                style={{ color: 'var(--adw-fg-muted)' }}
              >
                No projects match "{searchQuery}".
              </div>
            ) : (
              filteredProjects.map((project, index) => {
                const safeThumb = sanitizeExternalUrl(project.thumbnail_url);
                const isBusy = busyId === project.id;
                const isConfirmingDelete = confirmDeleteId === project.id;

                return (
                  <div
                    key={project.id}
                    className="flex flex-col gap-3 p-3.5 @lg:flex-row @lg:items-center @lg:justify-between"
                    style={{ borderColor: 'var(--adw-border)' }}
                  >
                    <div className="flex min-w-0 flex-1 items-start gap-3">
                      {/* Mini Thumbnail */}
                      <div
                        className="flex h-12 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl"
                        style={{
                          backgroundColor: 'var(--adw-window-bg)',
                          border: '1px solid var(--adw-border)',
                        }}
                      >
                        {safeThumb ? (
                          <img
                            src={safeThumb}
                            alt=""
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <FolderKanban
                            className="h-5 w-5"
                            style={{ color: 'var(--adw-fg-muted)' }}
                          />
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="truncate text-xs font-semibold">
                            {project.title}
                          </span>
                          <span
                            className="rounded-full px-2 py-0.5 text-[10px] font-medium"
                            style={{
                              backgroundColor: 'var(--adw-pill-bg)',
                              color: 'var(--adw-fg-secondary)',
                            }}
                          >
                            {project.category}
                          </span>
                          {project.is_featured && (
                            <span
                              className="inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[10px] font-semibold"
                              style={{
                                backgroundColor: 'var(--adw-accent-soft)',
                                color: 'var(--adw-accent)',
                              }}
                            >
                              <Star className="h-2.5 w-2.5 fill-current" />
                              Featured
                            </span>
                          )}
                        </div>
                        <p
                          className="mt-0.5 line-clamp-1 text-[11px]"
                          style={{ color: 'var(--adw-fg-muted)' }}
                        >
                          {project.short_description || 'No summary provided.'}
                        </p>
                      </div>
                    </div>

                    {/* Actions */}
                    {isConfirmingDelete ? (
                      <div className="flex shrink-0 items-center gap-1.5">
                        <span
                          className="text-[11px] font-medium"
                          style={{ color: 'var(--adw-destructive)' }}
                        >
                          Delete?
                        </span>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleDeleteProject(project)}
                          className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold text-white"
                          style={{ backgroundColor: 'var(--adw-destructive)' }}
                        >
                          {isBusy ? (
                            <Loader2 className="h-3 w-3 animate-spin" />
                          ) : (
                            <Check className="h-3 w-3" />
                          )}
                          <span>Confirm</span>
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => setConfirmDeleteId(null)}
                          className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium"
                          style={{
                            backgroundColor: 'var(--adw-pill-bg)',
                            color: 'var(--adw-fg)',
                          }}
                        >
                          <X className="h-3 w-3" />
                          <span>Cancel</span>
                        </button>
                      </div>
                    ) : (
                      <div className="flex shrink-0 flex-wrap items-center gap-1">
                        {!isSearching && (
                          <>
                            <button
                              type="button"
                              disabled={isBusy || index === 0}
                              onClick={() =>
                                void handleMoveProject(index, index - 1)
                              }
                              aria-label={`Move ${project.title} up`}
                              className="flex h-7 w-7 items-center justify-center rounded-lg transition-colors disabled:opacity-35"
                              style={{
                                backgroundColor: 'var(--adw-pill-bg)',
                                color: 'var(--adw-fg)',
                              }}
                            >
                              <ArrowUp className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={
                                isBusy || index === liveProjects.length - 1
                              }
                              onClick={() =>
                                void handleMoveProject(index, index + 1)
                              }
                              aria-label={`Move ${project.title} down`}
                              className="flex h-7 w-7 items-center justify-center rounded-lg transition-colors disabled:opacity-35"
                              style={{
                                backgroundColor: 'var(--adw-pill-bg)',
                                color: 'var(--adw-fg)',
                              }}
                            >
                              <ArrowDown className="h-3.5 w-3.5" />
                            </button>
                          </>
                        )}

                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleToggleFeatured(project)}
                          aria-label={
                            project.is_featured
                              ? `Unfeature ${project.title}`
                              : `Feature ${project.title}`
                          }
                          title={
                            project.is_featured
                              ? 'Remove from Featured'
                              : 'Mark as Featured'
                          }
                          className="flex h-7 w-7 items-center justify-center rounded-lg transition-colors disabled:opacity-50"
                          style={{
                            backgroundColor: project.is_featured
                              ? 'var(--adw-accent-soft)'
                              : 'var(--adw-pill-bg)',
                            color: project.is_featured
                              ? 'var(--adw-accent)'
                              : 'var(--adw-fg-muted)',
                          }}
                        >
                          <Star
                            className={`h-3.5 w-3.5 ${
                              project.is_featured ? 'fill-current' : ''
                            }`}
                          />
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            openApp('projects', { projectId: project.id })
                          }
                          aria-label={`View ${project.title} in Projects app`}
                          title="Open in Projects App"
                          className="flex h-7 w-7 items-center justify-center rounded-lg transition-colors"
                          style={{
                            backgroundColor: 'var(--adw-pill-bg)',
                            color: 'var(--adw-fg-secondary)',
                          }}
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </button>

                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => openEditEditor(project)}
                          className="inline-flex h-7 items-center gap-1 rounded-lg px-2.5 text-[11px] font-medium transition-colors"
                          style={{
                            backgroundColor: 'var(--adw-pill-bg)',
                            color: 'var(--adw-fg)',
                          }}
                        >
                          <Pencil className="h-3 w-3" />
                          <span>Edit</span>
                        </button>

                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => setConfirmDeleteId(project.id)}
                          aria-label={`Delete ${project.title}`}
                          className="flex h-7 w-7 items-center justify-center rounded-lg transition-colors"
                          style={{
                            backgroundColor: 'var(--adw-pill-bg)',
                            color: 'var(--adw-destructive)',
                          }}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </>
      )}
    </div>
  );
}
