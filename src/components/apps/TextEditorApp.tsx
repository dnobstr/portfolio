import { useMemo, useState } from 'react';
import {
  Check,
  Code,
  Copy,
  Eye,
  FileText,
  FolderKanban,
  Lock,
  SlidersHorizontal,
  User,
  WrapText,
} from 'lucide-react';
import { usePortfolioData } from '../../context/PortfolioDataContext';
import { useWindowManager } from '../../context/WindowManagerContext';
import {
  computeDocumentStats,
  splitDocumentLines,
} from '../../lib/textDocument';
import type { AppId } from '../../types/window';
import { MarkdownRenderer } from './MarkdownRenderer';

type EditorViewMode = 'preview' | 'source';

const QUICK_LAUNCH_APPS: ReadonlyArray<{
  appId: AppId;
  label: string;
  icon: typeof FolderKanban;
}> = [
  { appId: 'projects', label: 'Projects', icon: FolderKanban },
  { appId: 'about', label: 'About Me', icon: User },
  { appId: 'documents', label: 'Documents', icon: FileText },
  { appId: 'settings', label: 'Settings', icon: SlidersHorizontal },
];

export function TextEditorApp() {
  const { siteConfig } = usePortfolioData();
  const { openApp } = useWindowManager();

  const [viewMode, setViewMode] = useState<EditorViewMode>('preview');
  const [wordWrap, setWordWrap] = useState(true);
  const [copied, setCopied] = useState(false);

  const content = siteConfig.readme_content;

  const stats = useMemo(() => computeDocumentStats(content), [content]);
  const lines = useMemo(() => splitDocumentLines(content), [content]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API unavailable in restricted context
    }
  };

  return (
    <div
      className="flex h-full flex-col overflow-hidden"
      style={{ backgroundColor: 'var(--adw-view-bg)' }}
    >
      {/* GNOME Text Editor Sub-Toolbar */}
      <div
        className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b px-4 py-2"
        style={{
          backgroundColor: 'var(--adw-window-bg)',
          borderColor: 'var(--adw-border)',
        }}
      >
        {/* Document Identity */}
        <div className="flex items-center gap-2">
          <span className="font-mono text-xs font-semibold">readme.txt</span>
          <span
            className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium"
            style={{
              backgroundColor: 'var(--adw-pill-bg)',
              color: 'var(--adw-fg-muted)',
            }}
          >
            <Lock className="h-2.5 w-2.5" />
            Read-Only
          </span>
        </div>

        {/* Mode Switcher & Actions */}
        <div className="flex items-center gap-1.5">
          {/* Segmented Preview / Source Toggle */}
          <div
            role="tablist"
            aria-label="Document view mode"
            className="inline-flex rounded-full p-0.5"
            style={{
              backgroundColor: 'var(--adw-pill-bg)',
              border: '1px solid var(--adw-border)',
            }}
          >
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'preview'}
              onClick={() => setViewMode('preview')}
              className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors"
              style={
                viewMode === 'preview'
                  ? {
                      backgroundColor: 'var(--adw-accent)',
                      color: 'var(--adw-accent-fg)',
                    }
                  : { color: 'var(--adw-fg-secondary)' }
              }
            >
              <Eye className="h-3 w-3" />
              <span>Preview</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'source'}
              onClick={() => setViewMode('source')}
              className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors"
              style={
                viewMode === 'source'
                  ? {
                      backgroundColor: 'var(--adw-accent)',
                      color: 'var(--adw-accent-fg)',
                    }
                  : { color: 'var(--adw-fg-secondary)' }
              }
            >
              <Code className="h-3 w-3" />
              <span>Source</span>
            </button>
          </div>

          {viewMode === 'source' && (
            <button
              type="button"
              aria-pressed={wordWrap}
              onClick={() => setWordWrap((prev) => !prev)}
              title={wordWrap ? 'Disable word wrap' : 'Enable word wrap'}
              className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors"
              style={
                wordWrap
                  ? {
                      backgroundColor: 'var(--adw-accent-soft)',
                      color: 'var(--adw-accent)',
                    }
                  : {
                      backgroundColor: 'var(--adw-pill-bg)',
                      color: 'var(--adw-fg-secondary)',
                    }
              }
            >
              <WrapText className="h-3 w-3" />
              <span className="hidden @md:inline">Wrap</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => void handleCopy()}
            aria-label="Copy document text"
            className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors"
            style={{
              backgroundColor: 'var(--adw-pill-bg)',
              color: 'var(--adw-fg)',
            }}
          >
            {copied ? (
              <>
                <Check
                  className="h-3 w-3"
                  style={{ color: 'var(--adw-success)' }}
                />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-3 w-3" />
                <span className="hidden @sm:inline">Copy</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Document Body */}
      {viewMode === 'preview' ? (
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-6 @lg:px-8">
          <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
            <div className="adw-surface rounded-2xl p-5 @md:p-6">
              <MarkdownRenderer content={content} />
            </div>

            {/* Quick Desktop Launch Strip */}
            <div
              className="space-y-2 border-t pt-4"
              style={{ borderColor: 'var(--adw-border)' }}
            >
              <div
                className="text-[11px] font-semibold tracking-wider uppercase"
                style={{ color: 'var(--adw-fg-muted)' }}
              >
                Quick Launch
              </div>
              <div className="flex flex-wrap gap-2">
                {QUICK_LAUNCH_APPS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.appId}
                      type="button"
                      onClick={() => openApp(item.appId)}
                      className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-colors hover:brightness-110"
                      style={{
                        backgroundColor: 'var(--adw-pill-bg)',
                        border: '1px solid var(--adw-border)',
                        color: 'var(--adw-fg)',
                      }}
                    >
                      <Icon
                        className="h-3.5 w-3.5"
                        style={{ color: 'var(--adw-accent)' }}
                      />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="min-h-0 flex-1 overflow-auto font-mono text-xs leading-6">
          <div className="min-w-full py-3">
            {lines.map((line, index) => (
              <div
                key={index}
                className="flex items-start px-2 hover:bg-black/[0.04] dark:hover:bg-white/[0.04]"
              >
                <span
                  aria-hidden="true"
                  className="tabular-nums w-10 shrink-0 pr-3 text-right select-none"
                  style={{ color: 'var(--adw-fg-muted)' }}
                >
                  {index + 1}
                </span>
                <span
                  className={`min-w-0 flex-1 select-text ${
                    wordWrap
                      ? 'break-words whitespace-pre-wrap'
                      : 'whitespace-pre'
                  }`}
                  style={{ color: 'var(--adw-fg)' }}
                >
                  {line || '\u00A0'}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* GNOME Text Editor Status Bar */}
      <footer
        className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t px-4 py-1.5 font-mono text-[10px]"
        style={{
          backgroundColor: 'var(--adw-window-bg)',
          borderColor: 'var(--adw-border)',
          color: 'var(--adw-fg-muted)',
        }}
      >
        <div className="flex items-center gap-3">
          <span>UTF-8</span>
          <span>
            {viewMode === 'preview' ? 'Markdown Preview' : 'Plain Text'}
          </span>
        </div>
        <div className="tabular-nums flex items-center gap-3">
          <span>
            {stats.lines} {stats.lines === 1 ? 'line' : 'lines'}
          </span>
          <span>
            {stats.words} {stats.words === 1 ? 'word' : 'words'}
          </span>
          <span className="hidden @sm:inline">{stats.characters} chars</span>
        </div>
      </footer>
    </div>
  );
}
