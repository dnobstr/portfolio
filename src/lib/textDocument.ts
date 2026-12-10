import { sanitizeExternalUrl } from './format';

export interface DocumentStats {
  lines: number;
  words: number;
  characters: number;
  bytes: number;
}

export interface EmailContact {
  display: string;
  href: string;
}

/**
 * Normalizes CRLF / CR line endings and splits text into lines for the
 * line-numbered GNOME Text Editor source view.
 */
export function splitDocumentLines(content: string): string[] {
  const normalized = content.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  return normalized.length === 0 ? [''] : normalized.split('\n');
}

/**
 * Computes line, word, character, and UTF-8 byte counts for the Text Editor
 * read-only status bar.
 */
export function computeDocumentStats(content: string): DocumentStats {
  const normalized = content.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const lines = normalized.length === 0 ? 0 : normalized.split('\n').length;
  const trimmed = normalized.trim();
  const words = trimmed ? trimmed.split(/\s+/).filter(Boolean).length : 0;
  const characters = normalized.length;
  const bytes = new TextEncoder().encode(normalized).length;

  return { lines, words, characters, bytes };
}

/**
 * Derives 1–2 uppercase initials for the User (About Me) avatar fallback.
 */
export function getProfileInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (parts.length === 0) return 'PO';
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }

  return `${parts[0][0] ?? ''}${parts[parts.length - 1][0] ?? ''}`.toUpperCase();
}

/**
 * Normalizes either a bare email address or a `mailto:` URI into a safe
 * clickable mailto href and a clean display address for clipboard copy.
 */
export function resolveEmailContact(
  rawEmail: string | null | undefined
): EmailContact | null {
  if (!rawEmail) return null;
  const trimmed = rawEmail.trim();
  if (!trimmed) return null;

  const stripped = trimmed.toLowerCase().startsWith('mailto:')
    ? trimmed.slice(7).trim()
    : trimmed;

  // Reject whitespace, control characters, or malformed addresses
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(stripped)) {
    return null;
  }

  const safeHref = sanitizeExternalUrl(`mailto:${stripped}`);
  if (!safeHref) return null;

  return {
    display: stripped,
    href: safeHref,
  };
}

/**
 * Sanitizes a PDF URL and appends `#view=FitH&toolbar=1` when no hash fragment
 * is already present so desktop browsers frame resumes cleanly.
 */
export function buildPdfEmbedUrl(
  rawUrl: string | null | undefined
): string | null {
  const safe = sanitizeExternalUrl(rawUrl);
  if (!safe) return null;
  if (safe.startsWith('mailto:')) return null;
  if (safe.includes('#')) return safe;
  return `${safe}#view=FitH&toolbar=1`;
}

/**
 * Formats an external URL into a clean, readable host/path label for UI rows.
 */
export function formatDisplayHost(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    const cleanedPath = parsed.pathname.replace(/\/+$/, '');
    return cleanedPath && cleanedPath !== '/'
      ? `${parsed.host}${cleanedPath}`
      : parsed.host;
  } catch {
    return rawUrl;
  }
}
