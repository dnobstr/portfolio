import type { Project } from '../types/database';

export const CATEGORY_ALL = '__all__';
export const CATEGORY_FEATURED = '__featured__';

export interface ProjectCategoryFacet {
  id: string;
  label: string;
  count: number;
}

export interface ProjectFilterOptions {
  category: string;
  query: string;
}

/**
 * Builds ordered GNOME Software-style category facets for the Projects sidebar:
 * All -> Featured -> sorted unique project categories (excluding a literal
 * "Featured" category string so the sidebar never shows duplicate Featured entries).
 */
export function buildProjectCategories(
  projects: readonly Project[]
): ProjectCategoryFacet[] {
  const featuredCount = projects.filter((project) => project.is_featured).length;

  const categoryCounts = new Map<string, number>();
  for (const project of projects) {
    const trimmed = project.category.trim();
    if (!trimmed) continue;
    if (trimmed.toLowerCase() === 'featured') continue;
    categoryCounts.set(trimmed, (categoryCounts.get(trimmed) ?? 0) + 1);
  }

  const sortedCategories = Array.from(categoryCounts.entries())
    .sort(([a], [b]) => a.localeCompare(b, undefined, { sensitivity: 'base' }))
    .map<ProjectCategoryFacet>(([label, count]) => ({
      id: label,
      label,
      count,
    }));

  const facets: ProjectCategoryFacet[] = [
    { id: CATEGORY_ALL, label: 'All Projects', count: projects.length },
  ];

  if (featuredCount > 0) {
    facets.push({
      id: CATEGORY_FEATURED,
      label: 'Featured',
      count: featuredCount,
    });
  }

  return [...facets, ...sortedCategories];
}

/**
 * Filters projects by category facet and case-insensitive search query while
 * preserving the caller's sort_order / created_at ordering.
 */
export function filterProjects(
  projects: readonly Project[],
  options: ProjectFilterOptions
): Project[] {
  const normalizedQuery = options.query.trim().toLowerCase();

  return projects.filter((project) => {
    if (options.category === CATEGORY_FEATURED) {
      if (!project.is_featured) return false;
    } else if (options.category !== CATEGORY_ALL) {
      if (
        project.category.trim().toLowerCase() !==
        options.category.trim().toLowerCase()
      ) {
        return false;
      }
    }

    if (!normalizedQuery) return true;

    const haystack = [
      project.title,
      project.short_description,
      project.category,
      project.markdown_content,
    ]
      .join('\n')
      .toLowerCase();

    return haystack.includes(normalizedQuery);
  });
}

/**
 * Estimates reading time in whole minutes (~200 wpm, minimum 1 min) after
 * stripping common Markdown punctuation so case studies show clean metadata.
 */
export function estimateReadingTimeMinutes(markdown: string): number {
  const plainText = markdown
    .replace(/```[\s\S]*?```/g, (block) => block.replace(/```/g, ' '))
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/[#>*_~`|]/g, ' ')
    .trim();

  if (!plainText) return 1;
  const wordCount = plainText.split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(wordCount / 200));
}

/**
 * Resolves the previous and next projects around an active case study ID
 * within a given ordered list.
 */
export function getAdjacentProjects(
  projects: readonly Project[],
  activeId: string
): { prev: Project | null; next: Project | null } {
  const index = projects.findIndex((project) => project.id === activeId);
  if (index === -1) {
    return { prev: null, next: null };
  }

  return {
    prev: index > 0 ? projects[index - 1] : null,
    next: index < projects.length - 1 ? projects[index + 1] : null,
  };
}
