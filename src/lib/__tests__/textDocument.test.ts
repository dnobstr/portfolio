import { describe, expect, it } from 'vitest';
import {
  buildPdfEmbedUrl,
  computeDocumentStats,
  formatDisplayHost,
  getProfileInitials,
  resolveEmailContact,
  splitDocumentLines,
} from '../textDocument';

describe('splitDocumentLines', () => {
  it('normalizes LF, CRLF, and CR line endings', () => {
    expect(splitDocumentLines('a\nb\nc')).toEqual(['a', 'b', 'c']);
    expect(splitDocumentLines('a\r\nb\rc')).toEqual(['a', 'b', 'c']);
  });

  it('returns a single empty line for empty input', () => {
    expect(splitDocumentLines('')).toEqual(['']);
  });
});

describe('computeDocumentStats', () => {
  it('counts lines, words, characters, and UTF-8 bytes accurately', () => {
    expect(computeDocumentStats('Hello world\nGNOME 47')).toEqual({
      lines: 2,
      words: 4,
      characters: 20,
      bytes: 20,
    });
  });

  it('handles empty text and multi-byte UTF-8 characters', () => {
    expect(computeDocumentStats('')).toEqual({
      lines: 0,
      words: 0,
      characters: 0,
      bytes: 0,
    });
    const stats = computeDocumentStats('Café');
    expect(stats.characters).toBe(4);
    expect(stats.bytes).toBe(5);
  });
});

describe('getProfileInitials', () => {
  it('derives initials for multi-word, single-word, and blank names', () => {
    expect(getProfileInitials('Ada Lovelace')).toBe('AL');
    expect(getProfileInitials('Grace Murray Hopper')).toBe('GH');
    expect(getProfileInitials('Linus')).toBe('LI');
    expect(getProfileInitials('   ')).toBe('PO');
  });
});

describe('resolveEmailContact', () => {
  it('accepts bare emails and mailto URIs', () => {
    expect(resolveEmailContact('hello@example.com')).toEqual({
      display: 'hello@example.com',
      href: 'mailto:hello@example.com',
    });
    expect(resolveEmailContact('  mailto:admin@portfolio.dev ')).toEqual({
      display: 'admin@portfolio.dev',
      href: 'mailto:admin@portfolio.dev',
    });
  });

  it('rejects malformed or empty inputs', () => {
    expect(resolveEmailContact('')).toBeNull();
    expect(resolveEmailContact('not-an-email')).toBeNull();
    expect(resolveEmailContact('javascript:alert(1)')).toBeNull();
    expect(resolveEmailContact(null)).toBeNull();
  });
});

describe('buildPdfEmbedUrl', () => {
  it('appends fit-horizontal viewer params to valid URLs without an existing hash', () => {
    expect(buildPdfEmbedUrl('https://cdn.example.com/resume.pdf')).toBe(
      'https://cdn.example.com/resume.pdf#view=FitH&toolbar=1'
    );
    expect(buildPdfEmbedUrl('/defaults/cv.pdf')).toBe(
      '/defaults/cv.pdf#view=FitH&toolbar=1'
    );
  });

  it('preserves existing hash fragments and rejects unsafe or mailto URLs', () => {
    expect(buildPdfEmbedUrl('https://cdn.example.com/resume.pdf#page=2')).toBe(
      'https://cdn.example.com/resume.pdf#page=2'
    );
    expect(buildPdfEmbedUrl('javascript:alert(1)')).toBeNull();
    expect(buildPdfEmbedUrl('mailto:hello@example.com')).toBeNull();
    expect(buildPdfEmbedUrl(null)).toBeNull();
  });
});

describe('formatDisplayHost', () => {
  it('formats URLs into concise host + path labels', () => {
    expect(formatDisplayHost('https://github.com/dnobstr/')).toBe(
      'github.com/dnobstr'
    );
    expect(formatDisplayHost('https://example.com/')).toBe('example.com');
  });
});
