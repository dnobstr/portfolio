import { useState, type ComponentPropsWithoutRef } from 'react';
import Markdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { ExternalLink, ImageOff } from 'lucide-react';
import { sanitizeExternalUrl } from '../../lib/format';

interface MarkdownRendererProps {
  content: string;
  className?: string;
}

function SafeMarkdownImage({
  src,
  alt,
}: ComponentPropsWithoutRef<'img'>) {
  const [failed, setFailed] = useState(false);
  const safeSrc = sanitizeExternalUrl(src);

  if (!safeSrc || failed) {
    return (
      <span
        className="my-4 flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-xs"
        style={{
          backgroundColor: 'var(--adw-card-bg)',
          border: '1px solid var(--adw-border)',
          color: 'var(--adw-fg-muted)',
        }}
      >
        <ImageOff className="h-4 w-4 shrink-0" />
        <span>{alt || 'Image could not be loaded'}</span>
      </span>
    );
  }

  return (
    <img
      src={safeSrc}
      alt={alt ?? ''}
      loading="lazy"
      onError={() => setFailed(true)}
      className="my-4 max-h-[420px] w-auto max-w-full rounded-xl object-contain"
      style={{ border: '1px solid var(--adw-border)' }}
    />
  );
}

const MARKDOWN_COMPONENTS: Components = {
  a: ({ href, children }) => {
    const safeHref = sanitizeExternalUrl(href);
    if (!safeHref) {
      return <span className="underline decoration-dotted">{children}</span>;
    }

    const isMailto = safeHref.startsWith('mailto:');
    return (
      <a
        href={safeHref}
        target={isMailto ? undefined : '_blank'}
        rel={isMailto ? undefined : 'noopener noreferrer'}
        className="inline-flex items-baseline gap-1 font-medium underline decoration-current/40 underline-offset-2 transition-colors hover:decoration-current"
      >
        <span>{children}</span>
        {!isMailto && (
          <ExternalLink className="inline h-3 w-3 shrink-0 self-center opacity-70" />
        )}
      </a>
    );
  },
  img: SafeMarkdownImage,
  table: ({ children }) => (
    <div
      className="my-5 overflow-x-auto rounded-xl"
      style={{
        border: '1px solid var(--adw-border)',
        backgroundColor: 'var(--adw-card-bg)',
      }}
    >
      <table className="my-0 w-full border-collapse text-left text-xs sm:text-sm">
        {children}
      </table>
    </div>
  ),
  th: ({ children }) => (
    <th
      className="px-3.5 py-2.5 text-xs font-semibold"
      style={{
        backgroundColor: 'var(--adw-window-bg)',
        borderBottom: '1px solid var(--adw-border-strong)',
        color: 'var(--adw-fg)',
      }}
    >
      {children}
    </th>
  ),
  td: ({ children }) => (
    <td
      className="px-3.5 py-2.5 align-top"
      style={{ borderTop: '1px solid var(--adw-border)' }}
    >
      {children}
    </td>
  ),
  pre: ({ children }) => (
    <pre
      className="my-4 overflow-x-auto rounded-xl p-4 font-mono text-xs leading-relaxed"
      style={{
        backgroundColor: 'var(--adw-input-bg)',
        border: '1px solid var(--adw-border)',
        color: 'var(--adw-fg)',
      }}
    >
      {children}
    </pre>
  ),
};

export function MarkdownRenderer({
  content,
  className = '',
}: MarkdownRendererProps) {
  return (
    <div
      className={`adw-prose prose prose-sm max-w-none leading-relaxed ${className}`.trim()}
    >
      <Markdown
        remarkPlugins={[remarkGfm]}
        components={MARKDOWN_COMPONENTS}
      >
        {content}
      </Markdown>
    </div>
  );
}
