import { describe, expect, it } from 'vitest';
import type { Project } from '../../types/database';
import {
  buildProjectCategories,
  CATEGORY_ALL,
  CATEGORY_FEATURED,
  estimateReadingTimeMinutes,
  filterProjects,
  getAdjacentProjects,
} from '../projectsCatalog';

function makeProject(overrides: Partial<Project> & { id: string }): Project {
  return {
    title: 'Sample Project',
    short_description: 'Short description',
    markdown_content: '## Overview\n\nSome content.',
    thumbnail_url: null,
    link: null,
    category: 'Web Apps',
    is_featured: false,
    sort_order: 0,
    created_at: '2026-01-01T00:00:00.000Z',
    updated_at: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

const FIXTURES: Project[] = [
  makeProject({
    id: 'p1',
    title: 'GNOME Shell UI',
    short_description: 'Desktop window manager with Genie transitions',
    markdown_content: 'Built with React and Framer Motion.',
    category: 'Systems & UI',
    is_featured: true,
    sort_order: 0,
  }),
  makeProject({
    id: 'p2',
    title: 'CLI Telemetry Tool',
    short_description: 'Live terminal HUD for browser telemetry',
    markdown_content: 'Supports Conky and Nordic themes.',
    category: 'Developer Tools',
    is_featured: true,
    sort_order: 1,
  }),
  makeProject({
    id: 'p3',
    title: 'RLS Platform',
    short_description: 'Zero-server Postgres CMS',
    markdown_content: 'Uses SECURITY DEFINER functions.',
    category: 'Featured',
    is_featured: false,
    sort_order: 2,
  }),
  makeProject({
    id: 'p4',
    title: 'Design Token Kit',
    short_description: 'Adwaita CSS variables',
    markdown_content: 'Accessible accent palettes.',
    category: 'Systems & UI',
    is_featured: false,
    sort_order: 3,
  }),
];

describe('buildProjectCategories', () => {
  it('orders All, Featured, then sorted unique categories while deduplicating literal Featured', () => {
    const facets = buildProjectCategories(FIXTURES);
    expect(facets).toEqual([
      { id: CATEGORY_ALL, label: 'All Projects', count: 4 },
      { id: CATEGORY_FEATURED, label: 'Featured', count: 2 },
      { id: 'Developer Tools', label: 'Developer Tools', count: 1 },
      { id: 'Systems & UI', label: 'Systems & UI', count: 2 },
    ]);
  });

  it('omits Featured facet when no projects are featured', () => {
    const nonFeatured = [makeProject({ id: 'a', category: 'Web Apps' })];
    expect(buildProjectCategories(nonFeatured)).toEqual([
      { id: CATEGORY_ALL, label: 'All Projects', count: 1 },
      { id: 'Web Apps', label: 'Web Apps', count: 1 },
    ]);
  });

  it('handles an empty project list cleanly', () => {
    expect(buildProjectCategories([])).toEqual([
      { id: CATEGORY_ALL, label: 'All Projects', count: 0 },
    ]);
  });
});

describe('filterProjects', () => {
  it('filters by All, Featured, and named categories', () => {
    expect(
      filterProjects(FIXTURES, { category: CATEGORY_ALL, query: '' }).map(
        (p) => p.id
      )
    ).toEqual(['p1', 'p2', 'p3', 'p4']);

    expect(
      filterProjects(FIXTURES, { category: CATEGORY_FEATURED, query: '' }).map(
        (p) => p.id
      )
    ).toEqual(['p1', 'p2']);

    expect(
      filterProjects(FIXTURES, { category: 'Systems & UI', query: '' }).map(
        (p) => p.id
      )
    ).toEqual(['p1', 'p4']);
  });

  it('performs case-insensitive search across title, description, category, and markdown', () => {
    expect(
      filterProjects(FIXTURES, { category: CATEGORY_ALL, query: 'nordic' }).map(
        (p) => p.id
      )
    ).toEqual(['p2']);

    expect(
      filterProjects(FIXTURES, {
        category: 'Systems & UI',
        query: 'genie',
      }).map((p) => p.id)
    ).toEqual(['p1']);
  });
});

describe('estimateReadingTimeMinutes', () => {
  it('returns at least 1 minute for empty or short markdown', () => {
    expect(estimateReadingTimeMinutes('')).toBe(1);
    expect(estimateReadingTimeMinutes('# Hello world')).toBe(1);
  });

  it('scales cleanly for longer case studies', () => {
    const words = Array.from({ length: 450 }, (_, i) => `word${i}`).join(' ');
    expect(estimateReadingTimeMinutes(`## Title\n\n${words}`)).toBe(3);
  });
});

describe('getAdjacentProjects', () => {
  it('resolves prev and next projects at start, middle, end, and unknown IDs', () => {
    expect(getAdjacentProjects(FIXTURES, 'p1')).toEqual({
      prev: null,
      next: FIXTURES[1],
    });
    expect(getAdjacentProjects(FIXTURES, 'p2')).toEqual({
      prev: FIXTURES[0],
      next: FIXTURES[2],
    });
    expect(getAdjacentProjects(FIXTURES, 'p4')).toEqual({
      prev: FIXTURES[2],
      next: null,
    });
    expect(getAdjacentProjects(FIXTURES, 'missing')).toEqual({
      prev: null,
      next: null,
    });
  });
});
