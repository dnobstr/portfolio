import { useState } from 'react';
import {
  Download,
  ExternalLink,
  Eye,
  FileText,
  FolderKanban,
  User,
} from 'lucide-react';
import { usePortfolioData } from '../../context/PortfolioDataContext';
import { useWindowManager } from '../../context/WindowManagerContext';
import { sanitizeExternalUrl } from '../../lib/format';
import { buildPdfEmbedUrl } from '../../lib/textDocument';

interface DocumentsAppProps {
  isMobile: boolean;
}

export function DocumentsApp({ isMobile }: DocumentsAppProps) {
  const { siteConfig } = usePortfolioData();
  const { openApp } = useWindowManager();
  const [forceMobileEmbed, setForceMobileEmbed] = useState(false);

  const safeResumeUrl = sanitizeExternalUrl(siteConfig.resume_url);
  const validDownloadUrl =
    safeResumeUrl && !safeResumeUrl.startsWith('mailto:')
      ? safeResumeUrl
      : null;
  const embedUrl = buildPdfEmbedUrl(validDownloadUrl);
  const filename = siteConfig.resume_filename.trim() || 'Resume.pdf';

  return (
    <div
      className="flex h-full flex-col overflow-hidden"
      style={{ backgroundColor: 'var(--adw-view-bg)' }}
    >
      {/* GNOME Document Viewer (Papers/Evince) Toolbar */}
      <div
        className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b px-4 py-2.5"
        style={{
          backgroundColor: 'var(--adw-window-bg)',
          borderColor: 'var(--adw-border)',
        }}
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg"
            style={{
              backgroundColor: 'var(--adw-accent-soft)',
              color: 'var(--adw-accent)',
            }}
          >
            <FileText className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <div className="truncate font-mono text-xs font-semibold">
              {filename}
            </div>
            <div
              className="text-[10px]"
              style={{ color: 'var(--adw-fg-muted)' }}
            >
              {validDownloadUrl ? 'PDF Document · Ready' : 'Not Configured'}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {validDownloadUrl ? (
            <>
              <a
                href={validDownloadUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-colors"
                style={{
                  backgroundColor: 'var(--adw-pill-bg)',
                  color: 'var(--adw-fg)',
                }}
              >
                <ExternalLink className="h-3.5 w-3.5" />
                <span className="hidden @sm:inline">Open</span>
              </a>

              <a
                href={validDownloadUrl}
                download={filename}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-opacity hover:opacity-90"
                style={{
                  backgroundColor: 'var(--adw-accent)',
                  color: 'var(--adw-accent-fg)',
                }}
              >
                <Download className="h-3.5 w-3.5" />
                <span>Download</span>
              </a>
            </>
          ) : (
            <span
              className="rounded-full px-2.5 py-1 text-[11px] font-medium"
              style={{
                backgroundColor: 'var(--adw-pill-bg)',
                color: 'var(--adw-fg-muted)',
              }}
            >
              Awaiting PDF
            </span>
          )}
        </div>
      </div>

      {/* Main Viewer Area */}
      {!validDownloadUrl || !embedUrl ? (
        <div className="flex min-h-0 flex-1 items-center justify-center overflow-y-auto p-6">
          <div className="adw-surface flex w-full max-w-md flex-col items-center rounded-2xl p-6 text-center @md:p-8">
            <span
              className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl"
              style={{
                backgroundColor: 'var(--adw-accent-soft)',
                color: 'var(--adw-accent)',
              }}
            >
              <FileText className="h-7 w-7" />
            </span>

            <h2 className="text-base font-semibold tracking-tight">
              No Resume Uploaded Yet
            </h2>

            <span
              className="mt-2 rounded-full px-2.5 py-0.5 font-mono text-[11px]"
              style={{
                backgroundColor: 'var(--adw-pill-bg)',
                color: 'var(--adw-fg-secondary)',
              }}
            >
              {filename}
            </span>

            <p
              className="mt-3 text-xs leading-relaxed"
              style={{ color: 'var(--adw-fg-secondary)' }}
            >
              A downloadable Resume / CV PDF has not been linked in site
              configuration yet. In the meantime, explore the profile overview
              or featured engineering case studies.
            </p>

            <div className="mt-5 flex flex-wrap justify-center gap-2">
              <button
                type="button"
                onClick={() => openApp('about')}
                className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-opacity hover:opacity-90"
                style={{
                  backgroundColor: 'var(--adw-accent)',
                  color: 'var(--adw-accent-fg)',
                }}
              >
                <User className="h-3.5 w-3.5" />
                <span>About Me</span>
              </button>

              <button
                type="button"
                onClick={() => openApp('projects')}
                className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium"
                style={{
                  backgroundColor: 'var(--adw-pill-bg)',
                  color: 'var(--adw-fg)',
                }}
              >
                <FolderKanban className="h-3.5 w-3.5" />
                <span>Projects</span>
              </button>
            </div>
          </div>
        </div>
      ) : isMobile && !forceMobileEmbed ? (
        <div className="flex min-h-0 flex-1 items-center justify-center overflow-y-auto p-5">
          <div className="adw-surface flex w-full max-w-sm flex-col items-center rounded-2xl p-6 text-center">
            <span
              className="mb-3.5 flex h-14 w-14 items-center justify-center rounded-2xl"
              style={{
                backgroundColor: 'var(--adw-accent-soft)',
                color: 'var(--adw-accent)',
              }}
            >
              <FileText className="h-7 w-7" />
            </span>

            <h2 className="text-sm font-semibold">{filename}</h2>
            <p
              className="mt-1.5 text-xs leading-relaxed"
              style={{ color: 'var(--adw-fg-secondary)' }}
            >
              Open the PDF directly in your mobile viewer for smooth pinching,
              zooming, and sharing.
            </p>

            <div className="mt-5 flex w-full flex-col gap-2">
              <a
                href={validDownloadUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold"
                style={{
                  backgroundColor: 'var(--adw-accent)',
                  color: 'var(--adw-accent-fg)',
                }}
              >
                <ExternalLink className="h-3.5 w-3.5" />
                <span>Open PDF in Browser</span>
              </a>

              <a
                href={validDownloadUrl}
                download={filename}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-medium"
                style={{
                  backgroundColor: 'var(--adw-pill-bg)',
                  color: 'var(--adw-fg)',
                }}
              >
                <Download className="h-3.5 w-3.5" />
                <span>Download Copy</span>
              </a>

              <button
                type="button"
                onClick={() => setForceMobileEmbed(true)}
                className="mt-1 inline-flex items-center justify-center gap-1.5 text-[11px] font-medium"
                style={{ color: 'var(--adw-fg-muted)' }}
              >
                <Eye className="h-3 w-3" />
                <span>Try inline preview</span>
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col">
          <iframe
            src={embedUrl}
            title={filename}
            className="min-h-0 flex-1 border-0 bg-neutral-900/5"
          />
          <div
            className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t px-4 py-1.5 text-[11px]"
            style={{
              backgroundColor: 'var(--adw-window-bg)',
              borderColor: 'var(--adw-border)',
              color: 'var(--adw-fg-muted)',
            }}
          >
            <span>
              Using native browser PDF viewer · Not displaying properly?
            </span>
            <a
              href={validDownloadUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium underline underline-offset-2"
              style={{ color: 'var(--adw-accent)' }}
            >
              Open in new tab
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
