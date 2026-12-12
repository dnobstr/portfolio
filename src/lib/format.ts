import type { ScreensaverType } from '../types/database';

export const MAX_UPLOAD_BYTES = 25 * 1024 * 1024; // 25 MB

export type UploadCategory = 'image' | 'screensaver' | 'document' | 'markdown';

const ALLOWED_MIMES: Record<UploadCategory, readonly string[]> = {
  image: [
    'image/png',
    'image/jpeg',
    'image/webp',
    'image/gif',
    'image/svg+xml',
    'image/avif',
  ],
  screensaver: [
    'image/png',
    'image/jpeg',
    'image/webp',
    'image/gif',
    'image/svg+xml',
    'image/avif',
    'video/mp4',
    'video/webm',
  ],
  document: ['application/pdf'],
  markdown: ['text/markdown', 'text/plain', ''],
};

const RELATIVE_URL_BASE = 'https://relative.invalid';
// eslint-disable-next-line no-control-regex
const CONTROL_CHAR_PATTERN = /[\u0000-\u001F\u007F]/;
const UNSAFE_HTML_URL_CHAR_PATTERN = /[<>"'`\\]/;

function safeDecodeUriSegment(segment: string): string {
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
}

function encodeSafeUriComponent(value: string): string {
  return encodeURIComponent(value).replace(/'/g, '%27');
}

function encodeSafePathSegment(segment: string): string {
  return encodeSafeUriComponent(safeDecodeUriSegment(segment))
    .replace(/%40/gi, '@')
    .replace(/%3A/gi, ':')
    .replace(/%2C/gi, ',');
}

function formatSafeHost(parsed: URL): string | null {
  const hostname = parsed.hostname;
  if (!hostname) return null;

  let safeHostname: string;
  if (hostname.startsWith('[') && hostname.endsWith(']')) {
    const ipv6Inner = hostname.slice(1, -1);
    if (!/^[0-9a-fA-F:]+$/.test(ipv6Inner)) {
      return null;
    }
    safeHostname = `[${encodeSafeUriComponent(ipv6Inner).replace(/%3A/gi, ':')}]`;
  } else {
    safeHostname = encodeSafeUriComponent(hostname);
  }

  let safePort = '';
  if (parsed.port) {
    const portNumber = Number.parseInt(parsed.port, 10);
    if (!Number.isInteger(portNumber) || portNumber < 1 || portNumber > 65535) {
      return null;
    }
    safePort = `:${portNumber}`;
  }

  return `${safeHostname}${safePort}`;
}

function encodeSafeHash(hash: string): string {
  if (!hash) return '';
  const body = hash.startsWith('#') ? hash.slice(1) : hash;
  return `#${encodeSafeUriComponent(safeDecodeUriSegment(body))
    .replace(/%3D/gi, '=')
    .replace(/%26/gi, '&')
    .replace(/%2F/gi, '/')
    .replace(/%3A/gi, ':')
    .replace(/%2C/gi, ',')
    .replace(/%40/gi, '@')}`;
}

function formatSafePathAndQuery(parsed: URL): string {
  const safePath = parsed.pathname
    .split('/')
    .map(encodeSafePathSegment)
    .join('/');

  const queryParts: string[] = [];
  parsed.searchParams.forEach((value, key) => {
    queryParts.push(
      `${encodeSafeUriComponent(key)}=${encodeSafeUriComponent(value)}`
    );
  });
  const safeSearch = queryParts.length > 0 ? `?${queryParts.join('&')}` : '';
  const safeHash = encodeSafeHash(parsed.hash);

  return `${safePath}${safeSearch}${safeHash}`;
}

/**
 * Sanitizes a media or asset URL for safe use in `src` attributes (`<img>`, `<video>`, etc.).
 * Allows only `https:`, `http:`, and strictly same-origin root-relative paths (rejecting
 * protocol-relative `//`, `/\`, `mailto:`, `javascript:`, `data:`, and unescaped HTML chars).
 */
export function sanitizeMediaUrl(rawUrl: string | null | undefined): string | null {
  if (!rawUrl) return null;
  const trimmed = rawUrl.trim();
  if (!trimmed || CONTROL_CHAR_PATTERN.test(trimmed)) return null;

  if (trimmed.startsWith('/')) {
    if (trimmed.startsWith('//') || trimmed.startsWith('/\\')) {
      return null;
    }

    try {
      const parsed = new URL(trimmed, RELATIVE_URL_BASE);
      if (parsed.origin !== RELATIVE_URL_BASE) {
        return null;
      }

      const safeRelative = formatSafePathAndQuery(parsed);
      if (
        !safeRelative.startsWith('/') ||
        safeRelative.startsWith('//') ||
        UNSAFE_HTML_URL_CHAR_PATTERN.test(safeRelative)
      ) {
        return null;
      }
      return safeRelative;
    } catch {
      return null;
    }
  }

  try {
    const parsed = new URL(trimmed);
    const protocolPrefix =
      parsed.protocol === 'https:'
        ? 'https://'
        : parsed.protocol === 'http:'
          ? 'http://'
          : null;

    if (!protocolPrefix) {
      return null;
    }

    const safeHost = formatSafeHost(parsed);
    if (!safeHost) {
      return null;
    }

    const safeUrl = `${protocolPrefix}${safeHost}${formatSafePathAndQuery(parsed)}`;
    if (UNSAFE_HTML_URL_CHAR_PATTERN.test(safeUrl)) {
      return null;
    }
    return safeUrl;
  } catch {
    return null;
  }
}

export function sanitizeExternalUrl(rawUrl: string | null | undefined): string | null {
  if (!rawUrl) return null;
  const trimmed = rawUrl.trim();
  if (!trimmed || CONTROL_CHAR_PATTERN.test(trimmed)) return null;

  const safeMediaUrl = sanitizeMediaUrl(trimmed);
  if (safeMediaUrl) {
    return safeMediaUrl;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'mailto:') {
      const address = parsed.pathname.trim();
      if (!address || /[\s"'<>`\\]/.test(address)) {
        return null;
      }
      const safeAddress = encodeSafeUriComponent(safeDecodeUriSegment(address)).replace(
        /%40/gi,
        '@'
      );
      const queryParts: string[] = [];
      parsed.searchParams.forEach((value, key) => {
        queryParts.push(
          `${encodeSafeUriComponent(key)}=${encodeSafeUriComponent(value)}`
        );
      });
      const safeQuery = queryParts.length > 0 ? `?${queryParts.join('&')}` : '';
      return `mailto:${safeAddress}${safeQuery}`;
    }
    return null;
  } catch {
    return null;
  }
}

export function validateUploadFile(
  file: Pick<File, 'name' | 'size' | 'type'>,
  category: UploadCategory
): { ok: true } | { ok: false; error: string } {
  if (file.size <= 0) {
    return { ok: false, error: 'Selected file is empty.' };
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return {
      ok: false,
      error: `File exceeds the 25 MB upload limit (${formatFileSize(file.size)}).`,
    };
  }

  const allowed = ALLOWED_MIMES[category];
  if (category === 'markdown') {
    const lowerName = file.name.toLowerCase();
    const isMdExt = lowerName.endsWith('.md') || lowerName.endsWith('.markdown') || lowerName.endsWith('.txt');
    if (!isMdExt && !allowed.includes(file.type)) {
      return { ok: false, error: 'Please select a .md or .txt file.' };
    }
    return { ok: true };
  }

  if (!allowed.includes(file.type)) {
    return {
      ok: false,
      error: `Unsupported file type "${file.type || 'unknown'}" for ${category}.`,
    };
  }

  return { ok: true };
}

export function inferScreensaverType(mimeOrUrl: string): ScreensaverType {
  const lower = mimeOrUrl.toLowerCase();
  if (
    lower.startsWith('video/') ||
    lower.endsWith('.mp4') ||
    lower.endsWith('.webm')
  ) {
    return 'video';
  }
  if (lower === 'image/gif' || lower.endsWith('.gif')) {
    return 'gif';
  }
  return 'image';
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(1)} MB`;
}

export function formatTopBarDate(date: Date): string {
  const monthDay = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
  }).format(date);

  const time = new Intl.DateTimeFormat('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date);

  return `${monthDay}  ${time}`;
}

export function formatLockClock(date: Date): string {
  return new Intl.DateTimeFormat('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date);
}

export function formatLockDate(date: Date): string {
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  }).format(date);
}
