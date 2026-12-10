import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Clock,
  ExternalLink,
  FolderKanban,
  Layers,
  Search,
  Sparkles,
  Star,
  X,
} from 'lucide-react';
import { usePortfolioData } from '../../context/PortfolioDataContext';
import { sanitizeExternalUrl } from '../../lib/format';
import {
  buildProjectCategories,
  CATEGORY_ALL,
  CATEGORY_FEATURED,
  estimateReadingTimeMinutes,
  filterProjects,
  getAdjacentProjects,
} from '../../lib/projectsCatalog';
import type { Project } from '../../types/database';
import { MarkdownRenderer } from './MarkdownRenderer';

interface ProjectsAppProps {
  payload?: Record<string, unknown>;
}

const FALLBACK_GRADIENTS = [
  'linear-gradient(135deg, rgba(53, 132, 228, 0.34) 0%, rgba(28, 93, 182, 0.22) 100%)',
  'linear-gradient(135deg, rgba(33, 144, 164, 0.34) 0%, rgba(20, 99, 114, 0.22) 100%)',
  'linear-gradient(135deg, rgba(145, 65, 172, 0.32) 0%, rgba(97, 38, 118, 0.22) 100%)',
  'linear-gradient(135deg, rgba(58, 148, 74, 0.32) 0%, rgba(36, 104, 48, 0.22) 100%)',
];

function getFallbackGradient(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return FALLBACK_GRADIENTS[hash % FALLBACK_GRADIENTS.length];
}

function ProjectThumbnail({
  project,
  aspectClass = 'aspect-[16/9]',
}: {
  project: Project;
  aspectClass?: string;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const safeThumb = sanitizeExternalUrl(project.thumbnail_url);

  useEffect(() => {
    setImgFailed(false);
  }, [safeThumb]);

  if (safeThumb && !imgFailed) {
    return (
      <div
        className={`relative w-full overflow-hidden ${aspectClass}`}
        style={{ backgroundColor: 'var(--adw-window-bg)' }}
      >
        <img
          src={safeThumb}
          alt={project.title}
          loading="lazy"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative flex w-full items-center justify-center overflow-hidden ${aspectClass}`}
      style={{
        backgroundImage: getFallbackGradient(project.id),
        backgroundColor: 'var(--adw-window-bg)',
      }}
    >
      <div className="flex flex-col items-center gap-1.5 opacity-80">
        <FolderKanban
          className="h-8 w-8"
          style={{ color: 'var(--adw-fg)' }}
          strokeWidth={1.75}
        />
        <span
          className="text-[11px] font-medium tracking-wide"
          style={{ color: 'var(--adw-fg-secondary)' }}
        >
          {project.category}
        </span>
      </div>
    </div>
  );
}

export function ProjectsApp({ payload }: ProjectsAppProps) {
  const { projects, loading, isUsingDefaults } = usePortfolioData();

  const [selectedCategory, setSelectedCategory] = useState<string>(CATEGORY_ALL);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
  const detailScrollRef = useRef<HTMLDivElement | null>(null);

  // Support deep-linking into a specific project via window payload.
  useEffect(() => {
    const requestedId =
      typeof payload?.projectId === 'string' ? payload.projectId : null;
    if (!requestedId) return;
    if (projects.some((project) => project.id === requestedId)) {
      setActiveProjectId(requestedId);
    }
  }, [payload?.projectId, projects]);

  const categories = useMemo(
    () => buildProjectCategories(projects),
    [projects]
  );

  // Reset selected category if data refresh removes that facet.
  useEffect(() => {
    if (!categories.some((facet) => facet.id === selectedCategory)) {
      setSelectedCategory(CATEGORY_ALL);
    }
  }, [categories, selectedCategory]);

  const filteredProjects = useMemo(
    () =>
      filterProjects(projects, {
        category: selectedCategory,
        query: searchQuery,
      }),
    [projects, selectedCategory, searchQuery]
  );

  const activeProject = useMemo(
    () =>
      activeProjectId
        ? (projects.find((project) => project.id === activeProjectId) ?? null)
        : null,
    [projects, activeProjectId]
  );

  const adjacentPool = useMemo(() => {
    if (!activeProject) return filteredProjects;
    const inFiltered = filteredProjects.some((p) => p.id === activeProject.id);
    return inFiltered ? filteredProjects : projects;
  }, [activeProject, filteredProjects, projects]);

  const { prev: prevProject, next: nextProject } = useMemo(
    () =>
      activeProject
        ? getAdjacentProjects(adjacentPool, activeProject.id)
        : { prev: null, next: null },
    [adjacentPool, activeProject]
  );

  const handleOpenProject = (projectId: string) => {
    setActiveProjectId(projectId);
    detailScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // ==========================================================================
  // Full-Pane GFM Case Study Detail View
  // ==========================================================================
  if (activeProject) {
    const externalLink = sanitizeExternalUrl(activeProject.link);
    const readingMins = estimateReadingTimeMinutes(
      activeProject.markdown_content
    );
    const safeHeroThumb = sanitizeExternalUrl(activeProject.thumbnail_url);

    return (
      <div
        className="flex h-full flex-col overflow-hidden"
        style={{ backgroundColor: 'var(--adw-view-bg)' }}
      >
        {/* Sticky Case Study Sub-Toolbar */}
        <div
          className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b px-4 py-2.5"
          style={{
            backgroundColor: 'var(--adw-window-bg)',
            borderColor: 'var(--adw-border)',
          }}
        >
          <button
            type="button"
            onClick={() => setActiveProjectId(null)}
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-colors"
            style={{
              backgroundColor: 'var(--adw-pill-bg)',
              color: 'var(--adw-fg)',
            }}
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Projects</span>
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <span
              className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium"
              style={{
                backgroundColor: 'var(--adw-pill-bg)',
                color: 'var(--adw-fg-secondary)',
              }}
            >
              <Clock className="h-3 w-3" />
              {readingMins} min read
            </span>

            {externalLink && (
              <a
                href={externalLink}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-opacity hover:opacity-90"
                style={{
                  backgroundColor: 'var(--adw-accent)',
                  color: 'var(--adw-accent-fg)',
                }}
              >
                <span>Open Project</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
          </div>
        </div>

        {/* Scrollable Case Study Content */}
        <div ref={detailScrollRef} className="min-h-0 flex-1 overflow-y-auto">
          <article className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-5 py-6 @lg:px-8 @lg:py-8">
            {/* Article Header */}
            <header className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                {activeProject.is_featured && (
                  <span
                    className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
                    style={{
                      backgroundColor: 'var(--adw-accent-soft)',
                      color: 'var(--adw-accent)',
                    }}
                  >
                    <Star className="h-3 w-3 fill-current" />
                    Featured
                  </span>
                )}
                <span
                  className="rounded-full px-2.5 py-0.5 text-[11px] font-medium"
                  style={{
                    backgroundColor: 'var(--adw-pill-bg)',
                    color: 'var(--adw-fg-secondary)',
                  }}
                >
                  {activeProject.category}
                </span>
              </div>

              <h2 className="text-xl font-bold tracking-tight @lg:text-2xl">
                {activeProject.title}
              </h2>

              {activeProject.short_description && (
                <p
                  className="text-sm leading-relaxed"
                  style={{ color: 'var(--adw-fg-secondary)' }}
                >
                  {activeProject.short_description}
                </p>
              )}
            </header>

            {/* Optional Hero Thumbnail */}
            {safeHeroThumb && (
              <div
                className="overflow-hidden rounded-2xl"
                style={{ border: '1px solid var(--adw-border)' }}
              >
                <ProjectThumbnail
                  project={activeProject}
                  aspectClass="aspect-[21/9]"
                />
              </div>
            )}

            {/* Markdown Body */}
            <div
              className="adw-surface rounded-2xl p-5 @lg:p-7"
            >
              {activeProject.markdown_content.trim() ? (
                <MarkdownRenderer content={activeProject.markdown_content} />
              ) : (
                <p
                  className="text-xs italic"
                  style={{ color: 'var(--adw-fg-muted)' }}
                >
                  No detailed case study content has been added for this project
                  yet.
                </p>
              )}
            </div>

            {/* Previous / Next Case Study Footer */}
            {(prevProject || nextProject) && (
              <nav
                aria-label="Adjacent projects"
                className="grid grid-cols-1 gap-3 border-t pt-5 @md:grid-cols-2"
                style={{ borderColor: 'var(--adw-border)' }}
              >
                {prevProject ? (
                  <button
                    type="button"
                    onClick={() => handleOpenProject(prevProject.id)}
                    className="adw-surface flex items-center gap-3 rounded-2xl p-3.5 text-left transition-colors hover:brightness-105"
                  >
                    <ArrowLeft
                      className="h-4 w-4 shrink-0"
                      style={{ color: 'var(--adw-fg-muted)' }}
                    />
                    <div className="min-w-0">
                      <div
                        className="text-[10px] font-semibold tracking-wider uppercase"
                        style={{ color: 'var(--adw-fg-muted)' }}
                      >
                        Previous
                      </div>
                      <div className="truncate text-xs font-semibold">
                        {prevProject.title}
                      </div>
                    </div>
                  </button>
                ) : (
                  <div className="hidden @md:block" />
                )}

                {nextProject && (
                  <button
                    type="button"
                    onClick={() => handleOpenProject(nextProject.id)}
                    className="adw-surface flex items-center justify-end gap-3 rounded-2xl p-3.5 text-right transition-colors hover:brightness-105"
                  >
                    <div className="min-w-0">
                      <div
                        className="text-[10px] font-semibold tracking-wider uppercase"
                        style={{ color: 'var(--adw-fg-muted)' }}
                      >
                        Next
                      </div>
                      <div className="truncate text-xs font-semibold">
                        {nextProject.title}
                      </div>
                    </div>
                    <ArrowRight
                      className="h-4 w-4 shrink-0"
                      style={{ color: 'var(--adw-fg-muted)' }}
                    />
                  </button>
                )}
              </nav>
            )}
          </article>
        </div>
      </div>
    );
  }

  // ==========================================================================
  // GNOME Software-Style Browse Mode (Category Sidebar + Searchable Gallery)
  // ==========================================================================
  const activeFacetLabel =
    categories.find((facet) => facet.id === selectedCategory)?.label ??
    'All Projects';

  return (
    <div
      className="flex h-full flex-col overflow-hidden @2xl:flex-row"
      style={{ backgroundColor: 'var(--adw-view-bg)' }}
    >
      {/* Left Category Sidebar (Desktop / Wide Window) */}
      <aside
        aria-label="Project categories"
        className="hidden shrink-0 flex-col border-r p-3 @2xl:flex @2xl:w-52"
        style={{
          backgroundColor: 'var(--adw-sidebar-bg)',
          borderColor: 'var(--adw-border)',
        }}
      >
        <div
          className="mb-2 px-2.5 text-[11px] font-semibold tracking-wider uppercase"
          style={{ color: 'var(--adw-fg-muted)' }}
        >
          Explore
        </div>
        <nav className="space-y-1 overflow-y-auto">
          {categories.map((facet) => {
            const active = selectedCategory === facet.id;
            const Icon =
              facet.id === CATEGORY_ALL
                ? Layers
                : facet.id === CATEGORY_FEATURED
                  ? Star
                  : FolderKanban;

            return (
              <button
                key={facet.id}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => setSelectedCategory(facet.id)}
                className="flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-medium transition-colors"
                style={
                  active
                    ? {
                        backgroundColor: 'var(--adw-accent)',
                        color: 'var(--adw-accent-fg)',
                      }
                    : { color: 'var(--adw-fg)' }
                }
              >
                <span className="flex min-w-0 items-center gap-2">
                  <Icon className="h-3.5 w-3.5 shrink-0 opacity-85" />
                  <span className="truncate">{facet.label}</span>
                </span>
                <span
                  className="tabular-nums shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-semibold"
                  style={
                    active
                      ? { backgroundColor: 'rgba(255, 255, 255, 0.2)' }
                      : {
                          backgroundColor: 'var(--adw-pill-bg)',
                          color: 'var(--adw-fg-muted)',
                        }
                  }
                >
                  {facet.count}
                </span>
              </button>
            );
          })}
        </nav>

        {isUsingDefaults && (
          <div
            className="mt-auto rounded-xl px-2.5 py-2 text-[11px] leading-snug"
            style={{
              backgroundColor: 'var(--adw-pill-bg)',
              color: 'var(--adw-fg-muted)',
            }}
          >
            Showing built-in sample projects.
          </div>
        )}
      </aside>

      {/* Main Content Pane */}
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
        {/* Search & Compact Category Bar */}
        <div
          className="shrink-0 space-y-2.5 border-b px-4 py-3"
          style={{
            backgroundColor: 'var(--adw-window-bg)',
            borderColor: 'var(--adw-border)',
          }}
        >
          <div className="flex items-center gap-2.5">
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2"
                style={{ color: 'var(--adw-fg-muted)' }}
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Search projects, stack, or case studies…"
                aria-label="Search projects"
                className="adw-input w-full rounded-xl py-1.5 pr-8 pl-8.5 text-xs"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute top-1/2 right-2 flex h-5 w-5 -translate-y-1/2 items-center justify-center rounded-full"
                  style={{ color: 'var(--adw-fg-muted)' }}
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <span
              className="tabular-nums hidden shrink-0 text-[11px] font-medium @md:inline"
              style={{ color: 'var(--adw-fg-muted)' }}
            >
              {filteredProjects.length}{' '}
              {filteredProjects.length === 1 ? 'project' : 'projects'}
            </span>
          </div>

          {/* Horizontal Category Pills (Narrow Window / Mobile) */}
          <div
            role="tablist"
            aria-label="Project categories"
            className="flex gap-1.5 overflow-x-auto pb-0.5 @2xl:hidden"
          >
            {categories.map((facet) => {
              const active = selectedCategory === facet.id;
              return (
                <button
                  key={facet.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedCategory(facet.id)}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-medium transition-colors"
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
                  <span>{facet.label}</span>
                  <span className="tabular-nums text-[10px] opacity-80">
                    {facet.count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Scrollable Project Card Gallery */}
        <div className="min-h-0 flex-1 overflow-y-auto p-4 @lg:p-5">
          <div className="mb-3.5 flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold tracking-tight">
              {activeFacetLabel}
            </h2>
            {loading && (
              <span
                className="text-[11px]"
                style={{ color: 'var(--adw-fg-muted)' }}
              >
                Syncing…
              </span>
            )}
          </div>

          {filteredProjects.length === 0 ? (
            <div className="adw-surface mx-auto mt-6 flex max-w-sm flex-col items-center rounded-2xl p-6 text-center">
              <span
                className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl"
                style={{
                  backgroundColor: 'var(--adw-pill-bg)',
                  color: 'var(--adw-fg-muted)',
                }}
              >
                <Sparkles className="h-5 w-5" />
              </span>
              <h3 className="text-sm font-semibold">No Matching Projects</h3>
              <p
                className="mt-1 text-xs leading-relaxed"
                style={{ color: 'var(--adw-fg-secondary)' }}
              >
                Try a different keyword or switch back to all categories.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory(CATEGORY_ALL);
                  setSearchQuery('');
                }}
                className="mt-4 rounded-full px-3.5 py-1.5 text-xs font-semibold"
                style={{
                  backgroundColor: 'var(--adw-accent)',
                  color: 'var(--adw-accent-fg)',
                }}
              >
                Clear Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 @3xl:grid-cols-2">
              {filteredProjects.map((project) => {
                const readMinutes = estimateReadingTimeMinutes(
                  project.markdown_content
                );

                return (
                  <button
                    key={project.id}
                    type="button"
                    onClick={() => handleOpenProject(project.id)}
                    className="adw-surface group flex flex-col overflow-hidden rounded-2xl text-left transition-all hover:-translate-y-0.5 hover:shadow-lg"
                  >
                    <div className="relative w-full">
                      <ProjectThumbnail project={project} />
                      {project.is_featured && (
                        <span
                          className="absolute top-2.5 left-2.5 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold text-white shadow-sm backdrop-blur-md"
                          style={{ backgroundColor: 'rgba(0, 0, 0, 0.58)' }}
                        >
                          <Star className="h-2.5 w-2.5 fill-amber-400 text-amber-400" />
                          Featured
                        </span>
                      )}
                    </div>

                    <div className="flex flex-1 flex-col gap-2 p-4">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-sm font-semibold tracking-tight group-hover:underline">
                          {project.title}
                        </h3>
                        <span
                          className="shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium"
                          style={{
                            backgroundColor: 'var(--adw-pill-bg)',
                            color: 'var(--adw-fg-secondary)',
                          }}
                        >
                          {project.category}
                        </span>
                      </div>

                      <p
                        className="line-clamp-3 text-xs leading-relaxed"
                        style={{ color: 'var(--adw-fg-secondary)' }}
                      >
                        {project.short_description}
                      </p>

                      <div
                        className="mt-auto flex items-center justify-between pt-2 text-[11px]"
                        style={{ color: 'var(--adw-fg-muted)' }}
                      >
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {readMinutes} min read
                        </span>
                        <span
                          className="inline-flex items-center gap-1 font-medium transition-transform group-hover:translate-x-0.5"
                          style={{ color: 'var(--adw-accent)' }}
                        >
                          Read Case Study
                          <ArrowRight className="h-3 w-3" />
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
