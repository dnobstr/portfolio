import { describe, expect, it } from 'vitest';
import {
  buildStorageObjectPath,
  computeReorderUpdates,
  extractStoragePathFromPublicUrl,
  normalizeTechStack,
  parseTechStackInput,
  projectToInsert,
  validateEmailChange,
  validatePasswordChange,
  validateProjectDraft,
  validateSiteConfigMediaDraft,
  validateSiteConfigProfileDraft,
} from '../adminCms';
import { DEFAULT_PROJECTS } from '../defaults';

describe('buildStorageObjectPath', () => {
  it('sanitizes filenames and preserves folder prefix and extension', () => {
    const path = buildStorageObjectPath(
      'wallpapers',
      'My Awesome GNOME Wallpaper (4K)!.WEBP',
      1700000000000,
      'abc123'
    );
    expect(path).toBe(
      'wallpapers/1700000000000-abc123-my-awesome-gnome-wallpaper-4k.webp'
    );
  });

  it('handles filenames without extensions or special-only names safely', () => {
    const path = buildStorageObjectPath('resumes', '!!!', 1700000000001, 'xyz');
    expect(path).toBe('resumes/1700000000001-xyz-asset');
  });
});

describe('extractStoragePathFromPublicUrl', () => {
  it('extracts bucket-relative paths from Supabase public URLs', () => {
    const url =
      'https://demo.supabase.co/storage/v1/object/public/portfolio-media/projects/1700-abc-thumb.webp?v=1';
    expect(extractStoragePathFromPublicUrl(url, 'portfolio-media')).toBe(
      'projects/1700-abc-thumb.webp'
    );
  });

  it('returns null for external URLs, other buckets, and local defaults', () => {
    expect(
      extractStoragePathFromPublicUrl(
        'https://images.unsplash.com/photo-123',
        'portfolio-media'
      )
    ).toBeNull();
    expect(
      extractStoragePathFromPublicUrl(
        'https://demo.supabase.co/storage/v1/object/public/other-bucket/a.png',
        'portfolio-media'
      )
    ).toBeNull();
    expect(
      extractStoragePathFromPublicUrl(
        '/portfolio/defaults/default-wallpaper.svg',
        'portfolio-media'
      )
    ).toBeNull();
    expect(extractStoragePathFromPublicUrl(null, 'portfolio-media')).toBeNull();
  });
});

describe('tech stack normalization', () => {
  it('deduplicates case-insensitively while preserving first-seen casing', () => {
    expect(
      normalizeTechStack([
        '  React ',
        'TypeScript',
        'react',
        '',
        '  Tailwind   CSS  ',
        'TYPESCRIPT',
      ])
    ).toEqual(['React', 'TypeScript', 'Tailwind CSS']);
  });

  it('splits comma and newline input and merges with existing tags', () => {
    expect(
      parseTechStackInput('Supabase, Docker\nreact, Rust', ['React', 'Vite'])
    ).toEqual(['React', 'Vite', 'Supabase', 'Docker', 'Rust']);
  });
});

describe('validateProjectDraft', () => {
  it('returns sanitized ProjectInsert for valid input', () => {
    const result = validateProjectDraft({
      title: '  GNOME Portfolio  ',
      short_description: '  Interactive desktop SPA  ',
      markdown_content: '## Hello\nWorld',
      thumbnail_url: 'https://cdn.example.com/thumb.png',
      link: 'https://github.com/dnobstr/portfolio',
      category: '  ',
      is_featured: true,
      sort_order: 2.6,
    });

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value).toEqual({
        title: 'GNOME Portfolio',
        short_description: 'Interactive desktop SPA',
        markdown_content: '## Hello\nWorld',
        thumbnail_url: 'https://cdn.example.com/thumb.png',
        link: 'https://github.com/dnobstr/portfolio',
        category: 'Web Apps',
        is_featured: true,
        sort_order: 3,
      });
    }
  });

  it('rejects missing title and unsafe javascript/mailto URLs', () => {
    const result = validateProjectDraft({
      title: '   ',
      short_description: '',
      markdown_content: '',
      thumbnail_url: 'mailto:bad@example.com',
      link: 'javascript:alert(1)',
      category: 'Web Apps',
      is_featured: false,
      sort_order: 0,
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.title).toBeDefined();
      expect(result.errors.thumbnail_url).toBeDefined();
      expect(result.errors.link).toBeDefined();
    }
  });
});

describe('validateSiteConfigMediaDraft', () => {
  it('normalizes resume filename to .pdf and accepts valid media URLs', () => {
    const result = validateSiteConfigMediaDraft({
      wallpaper_url: '/portfolio/defaults/default-wallpaper.svg',
      boot_logo_url: '',
      screensaver_url: 'https://cdn.example.com/loop.mp4',
      screensaver_type: 'video',
      resume_url: 'https://cdn.example.com/cv.pdf',
      resume_filename: 'My_Resume_2026',
    });

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.wallpaper_url).toBe(
        '/portfolio/defaults/default-wallpaper.svg'
      );
      expect(result.value.boot_logo_url).toBeNull();
      expect(result.value.screensaver_type).toBe('video');
      expect(result.value.resume_filename).toBe('My_Resume_2026.pdf');
    }
  });

  it('rejects invalid URLs on branding fields', () => {
    const result = validateSiteConfigMediaDraft({
      wallpaper_url: 'javascript:evil()',
      boot_logo_url: 'not-a-url',
      screensaver_url: 'data:text/html,hi',
      screensaver_type: 'image',
      resume_url: 'mailto:test@example.com',
      resume_filename: 'Resume.pdf',
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.wallpaper_url).toBeDefined();
      expect(result.errors.boot_logo_url).toBeDefined();
      expect(result.errors.screensaver_url).toBeDefined();
      expect(result.errors.resume_url).toBeDefined();
    }
  });
});

describe('validateSiteConfigProfileDraft', () => {
  it('sanitizes profile, email, social links, and tech stack', () => {
    const result = validateSiteConfigProfileDraft({
      profile_name: '  Ada Lovelace ',
      profile_title: '  Systems Engineer ',
      profile_bio: '  Builds reliable systems. ',
      profile_avatar_url: 'https://cdn.example.com/ada.png',
      tech_stack: ['TypeScript', 'typescript', 'Rust'],
      social_links: {
        github: 'https://github.com/ada',
        linkedin: '',
        website: 'https://ada.dev',
        email: 'mailto:ada@example.com',
      },
      readme_content: '# Hello',
    });

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.profile_name).toBe('Ada Lovelace');
      expect(result.value.tech_stack).toEqual(['TypeScript', 'Rust']);
      expect(result.value.social_links).toEqual({
        github: 'https://github.com/ada',
        linkedin: '',
        website: 'https://ada.dev/',
        email: 'ada@example.com',
      });
    }
  });

  it('rejects blank profile name and invalid social links/email', () => {
    const result = validateSiteConfigProfileDraft({
      profile_name: ' ',
      profile_title: '',
      profile_bio: '',
      profile_avatar_url: '',
      tech_stack: [],
      social_links: {
        github: 'javascript:alert(1)',
        linkedin: 'bad-url',
        website: '',
        email: 'not-an-email',
      },
      readme_content: '',
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.profile_name).toBeDefined();
      expect(result.errors.github).toBeDefined();
      expect(result.errors.linkedin).toBeDefined();
      expect(result.errors.email).toBeDefined();
    }
  });
});

describe('computeReorderUpdates', () => {
  it('returns only rows whose sort_order changed after moving an item', () => {
    const items = [
      { id: 'a', sort_order: 0 },
      { id: 'b', sort_order: 1 },
      { id: 'c', sort_order: 2 },
    ];
    expect(computeReorderUpdates(items, 0, 1)).toEqual([
      { id: 'b', sort_order: 0 },
      { id: 'a', sort_order: 1 },
    ]);
  });

  it('returns empty array for no-op or out-of-bounds indices', () => {
    const items = [{ id: 'a', sort_order: 0 }];
    expect(computeReorderUpdates(items, 0, 0)).toEqual([]);
    expect(computeReorderUpdates(items, -1, 0)).toEqual([]);
    expect(computeReorderUpdates(items, 0, 5)).toEqual([]);
  });
});

describe('admin credential validators', () => {
  it('validates email change rules', () => {
    expect(validateEmailChange('', 'admin@example.com').ok).toBe(false);
    expect(validateEmailChange('bad-email', 'admin@example.com').ok).toBe(false);
    expect(validateEmailChange('ADMIN@example.com', 'admin@example.com').ok).toBe(
      false
    );
    expect(validateEmailChange('new@example.com', 'admin@example.com')).toEqual({
      ok: true,
      email: 'new@example.com',
    });
  });

  it('validates password length and confirmation match', () => {
    expect(validatePasswordChange('short', 'short').ok).toBe(false);
    expect(validatePasswordChange('longenough1', 'different1').ok).toBe(false);
    expect(validatePasswordChange('strongpass123', 'strongpass123')).toEqual({
      ok: true,
      password: 'strongpass123',
    });
  });
});

describe('projectToInsert', () => {
  it('strips synthetic IDs and timestamps when preparing starter seeds', () => {
    const insert = projectToInsert(DEFAULT_PROJECTS[0]);
    expect('id' in insert).toBe(false);
    expect('created_at' in insert).toBe(false);
    expect(insert.title).toBe(DEFAULT_PROJECTS[0].title);
  });
});
