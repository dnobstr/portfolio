import type {
  Project,
  ProjectInsert,
  ScreensaverType,
  SiteConfigUpdate,
  SocialLinks,
} from '../types/database';
import { sanitizeExternalUrl } from './format';
import { resolveEmailContact } from './textDocument';

export type MediaFolder =
  | 'wallpapers'
  | 'branding'
  | 'screensavers'
  | 'avatars'
  | 'resumes'
  | 'projects';

export interface ProjectDraft {
  title: string;
  short_description: string;
  markdown_content: string;
  thumbnail_url: string;
  link: string;
  category: string;
  is_featured: boolean;
  sort_order: number;
}

export interface SiteConfigMediaDraft {
  wallpaper_url: string;
  boot_logo_url: string;
  screensaver_url: string;
  screensaver_type: ScreensaverType;
  resume_url: string;
  resume_filename: string;
}

export interface SiteConfigProfileDraft {
  profile_name: string;
  profile_title: string;
  profile_bio: string;
  profile_avatar_url: string;
  tech_stack: string[];
  social_links: SocialLinks;
  readme_content: string;
}

export interface ReorderPatch {
  id: string;
  sort_order: number;
}

export type ValidationResult<T> =
  | { ok: true; value: T }
  | { ok: false; errors: Record<string, string> };

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const VALID_SCREENSAVER_TYPES: readonly ScreensaverType[] = [
  'image',
  'gif',
  'video',
];

function sanitizeOptionalAssetUrl(raw: string): {
  valid: boolean;
  value: string | null;
} {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { valid: true, value: null };
  }

  const sanitized = sanitizeExternalUrl(trimmed);
  if (!sanitized || sanitized.startsWith('mailto:')) {
    return { valid: false, value: null };
  }

  return { valid: true, value: sanitized };
}

function sanitizeOptionalWebUrl(raw: string | undefined): {
  valid: boolean;
  value: string;
} {
  const trimmed = (raw ?? '').trim();
  if (!trimmed) {
    return { valid: true, value: '' };
  }

  const sanitized = sanitizeExternalUrl(trimmed);
  if (!sanitized || sanitized.startsWith('mailto:')) {
    return { valid: false, value: '' };
  }

  return { valid: true, value: sanitized };
}

/**
 * Generates a collision-free, URL-safe object path inside the `portfolio-media`
 * Supabase Storage bucket.
 */
export function buildStorageObjectPath(
  folder: MediaFolder,
  originalFilename: string,
  timestamp: number = Date.now(),
  randomToken?: string
): string {
  const trimmed = originalFilename.trim() || 'asset';
  const lastDot = trimmed.lastIndexOf('.');
  const rawBase = lastDot > 0 ? trimmed.slice(0, lastDot) : trimmed;
  const rawExt = lastDot > 0 ? trimmed.slice(lastDot + 1) : '';

  const safeBase =
    rawBase
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48) || 'asset';

  const safeExt = rawExt
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
    .slice(0, 10);

  const token = (
    randomToken ?? Math.random().toString(36).slice(2, 8)
  ).replace(/[^a-z0-9]/gi, '').toLowerCase() || 'file';

  const filename = safeExt
    ? `${timestamp}-${token}-${safeBase}.${safeExt}`
    : `${timestamp}-${token}-${safeBase}`;

  return `${folder}/${filename}`;
}

/**
 * Extracts the bucket-relative object path from a Supabase Storage public URL.
 * Returns `null` for external URLs, local `/defaults/` paths, or other buckets.
 */
export function extractStoragePathFromPublicUrl(
  url: string | null | undefined,
  bucket: string
): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (!trimmed || trimmed.startsWith('/')) return null;

  try {
    const parsed = new URL(trimmed);
    const marker = `/storage/v1/object/public/${bucket}/`;
    const markerIndex = parsed.pathname.indexOf(marker);
    if (markerIndex === -1) return null;

    const encodedPath = parsed.pathname.slice(markerIndex + marker.length);
    if (!encodedPath) return null;

    const decoded = decodeURIComponent(encodedPath).replace(/^\/+/, '');
    return decoded || null;
  } catch {
    return null;
  }
}

/**
 * Normalizes a list of tech-stack tags: trims whitespace, removes blanks, and
 * deduplicates case-insensitively while preserving first-seen casing.
 */
export function normalizeTechStack(items: readonly string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];

  for (const item of items) {
    const cleaned = item.trim().replace(/\s+/g, ' ');
    if (!cleaned) continue;
    const key = cleaned.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(cleaned);
  }

  return result;
}

/**
 * Splits a comma- or newline-delimited tech-stack input string and merges with
 * existing tags.
 */
export function parseTechStackInput(
  rawInput: string,
  existing: readonly string[] = []
): string[] {
  const tokens = rawInput.split(/[,\n]+/);
  return normalizeTechStack([...existing, ...tokens]);
}

/**
 * Validates and sanitizes a project editor form draft into a Supabase-ready
 * `ProjectInsert` payload.
 */
export function validateProjectDraft(
  draft: ProjectDraft
): ValidationResult<ProjectInsert> {
  const errors: Record<string, string> = {};

  const title = draft.title.trim();
  if (!title) {
    errors.title = 'Project title is required.';
  }

  const category = draft.category.trim() || 'Web Apps';
  const shortDescription = draft.short_description.trim();

  const thumb = sanitizeOptionalAssetUrl(draft.thumbnail_url);
  if (!thumb.valid) {
    errors.thumbnail_url =
      'Thumbnail must be a valid http(s) URL or relative path.';
  }

  const trimmedLink = draft.link.trim();
  let safeLink: string | null = null;
  if (trimmedLink) {
    const parsedLink = sanitizeExternalUrl(trimmedLink);
    if (!parsedLink) {
      errors.link = 'Project link must be a valid http(s) or mailto URL.';
    } else {
      safeLink = parsedLink;
    }
  }

  const sortOrder = Number.isFinite(draft.sort_order)
    ? Math.max(0, Math.round(draft.sort_order))
    : 0;

  if (Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    value: {
      title,
      short_description: shortDescription,
      markdown_content: draft.markdown_content,
      thumbnail_url: thumb.value,
      link: safeLink,
      category,
      is_featured: Boolean(draft.is_featured),
      sort_order: sortOrder,
    },
  };
}

/**
 * Validates the Branding, Media & Resume section draft into a `SiteConfigUpdate`.
 */
export function validateSiteConfigMediaDraft(
  draft: SiteConfigMediaDraft
): ValidationResult<SiteConfigUpdate> {
  const errors: Record<string, string> = {};

  const wallpaper = sanitizeOptionalAssetUrl(draft.wallpaper_url);
  if (!wallpaper.valid) {
    errors.wallpaper_url =
      'Wallpaper must be a valid http(s) URL or local default path.';
  }

  const bootLogo = sanitizeOptionalAssetUrl(draft.boot_logo_url);
  if (!bootLogo.valid) {
    errors.boot_logo_url =
      'Boot logo must be a valid http(s) URL or local default path.';
  }

  const screensaver = sanitizeOptionalAssetUrl(draft.screensaver_url);
  if (!screensaver.valid) {
    errors.screensaver_url =
      'Screensaver must be a valid http(s) media URL.';
  }

  const resume = sanitizeOptionalAssetUrl(draft.resume_url);
  if (!resume.valid) {
    errors.resume_url = 'Resume must be a valid http(s) PDF URL.';
  }

  const screensaverType: ScreensaverType = VALID_SCREENSAVER_TYPES.includes(
    draft.screensaver_type
  )
    ? draft.screensaver_type
    : 'image';

  const rawFilename = draft.resume_filename.trim() || 'Resume.pdf';
  const resumeFilename = rawFilename.toLowerCase().endsWith('.pdf')
    ? rawFilename
    : `${rawFilename}.pdf`;

  if (Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    value: {
      wallpaper_url: wallpaper.value,
      boot_logo_url: bootLogo.value,
      screensaver_url: screensaver.value,
      screensaver_type: screensaverType,
      resume_url: resume.value,
      resume_filename: resumeFilename,
    },
  };
}

/**
 * Validates the Profile & `readme.txt` section draft into a `SiteConfigUpdate`.
 */
export function validateSiteConfigProfileDraft(
  draft: SiteConfigProfileDraft
): ValidationResult<SiteConfigUpdate> {
  const errors: Record<string, string> = {};

  const profileName = draft.profile_name.trim();
  if (!profileName) {
    errors.profile_name = 'Display name is required.';
  }

  const avatar = sanitizeOptionalAssetUrl(draft.profile_avatar_url);
  if (!avatar.valid) {
    errors.profile_avatar_url =
      'Avatar must be a valid http(s) image URL or relative path.';
  }

  const github = sanitizeOptionalWebUrl(draft.social_links.github);
  if (!github.valid) {
    errors.github = 'GitHub link must be a valid http(s) URL.';
  }

  const linkedin = sanitizeOptionalWebUrl(draft.social_links.linkedin);
  if (!linkedin.valid) {
    errors.linkedin = 'LinkedIn link must be a valid http(s) URL.';
  }

  const website = sanitizeOptionalWebUrl(draft.social_links.website);
  if (!website.valid) {
    errors.website = 'Website link must be a valid http(s) URL.';
  }

  const rawEmail = (draft.social_links.email ?? '').trim();
  let normalizedEmail = '';
  if (rawEmail) {
    const resolved = resolveEmailContact(rawEmail);
    if (!resolved) {
      errors.email = 'Please enter a valid contact email address.';
    } else {
      normalizedEmail = resolved.display;
    }
  }

  if (Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }

  const socialLinks: SocialLinks = {
    github: github.value,
    linkedin: linkedin.value,
    website: website.value,
    email: normalizedEmail,
  };

  return {
    ok: true,
    value: {
      profile_name: profileName,
      profile_title: draft.profile_title.trim(),
      profile_bio: draft.profile_bio.trim(),
      profile_avatar_url: avatar.value,
      tech_stack: normalizeTechStack(draft.tech_stack),
      social_links: socialLinks,
      readme_content: draft.readme_content,
    },
  };
}

/**
 * Computes contiguous `sort_order` updates after moving an item from
 * `fromIndex` to `toIndex`, returning only rows whose `sort_order` changed.
 */
export function computeReorderUpdates(
  projects: readonly Pick<Project, 'id' | 'sort_order'>[],
  fromIndex: number,
  toIndex: number
): ReorderPatch[] {
  if (
    fromIndex === toIndex ||
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= projects.length ||
    toIndex >= projects.length
  ) {
    return [];
  }

  const reordered = [...projects];
  const [moved] = reordered.splice(fromIndex, 1);
  reordered.splice(toIndex, 0, moved);

  const patches: ReorderPatch[] = [];
  reordered.forEach((project, nextOrder) => {
    if (project.sort_order !== nextOrder) {
      patches.push({ id: project.id, sort_order: nextOrder });
    }
  });

  return patches;
}

/**
 * Validates an Admin login email change request before calling Supabase Auth.
 */
export function validateEmailChange(
  newEmail: string,
  currentEmail?: string | null
): { ok: true; email: string } | { ok: false; error: string } {
  const trimmed = newEmail.trim();
  if (!trimmed) {
    return { ok: false, error: 'Please enter a new email address.' };
  }
  if (!EMAIL_PATTERN.test(trimmed)) {
    return { ok: false, error: 'Please enter a valid email address.' };
  }
  if (
    currentEmail &&
    trimmed.toLowerCase() === currentEmail.trim().toLowerCase()
  ) {
    return {
      ok: false,
      error: 'New email must be different from your current login email.',
    };
  }
  return { ok: true, email: trimmed };
}

/**
 * Validates an Admin password update request before calling Supabase Auth.
 */
export function validatePasswordChange(
  newPassword: string,
  confirmPassword: string
): { ok: true; password: string } | { ok: false; error: string } {
  if (newPassword.length < 8) {
    return {
      ok: false,
      error: 'Password must be at least 8 characters long.',
    };
  }
  if (newPassword !== confirmPassword) {
    return {
      ok: false,
      error: 'Password confirmation does not match.',
    };
  }
  return { ok: true, password: newPassword };
}

/**
 * Converts a starter/default `Project` into a clean `ProjectInsert` record
 * suitable for seeding an empty Supabase `projects` table.
 */
export function projectToInsert(project: Project): ProjectInsert {
  return {
    title: project.title,
    short_description: project.short_description,
    markdown_content: project.markdown_content,
    thumbnail_url: project.thumbnail_url,
    link: project.link,
    category: project.category,
    is_featured: project.is_featured,
    sort_order: project.sort_order,
  };
}
