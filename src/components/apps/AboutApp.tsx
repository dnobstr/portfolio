import { useEffect, useState } from 'react';
import {
  Check,
  Code2,
  Copy,
  ExternalLink,
  FileText,
  FolderKanban,
  Github,
  Globe,
  Linkedin,
  Mail,
} from 'lucide-react';
import { usePortfolioData } from '../../context/PortfolioDataContext';
import { useWindowManager } from '../../context/WindowManagerContext';
import { sanitizeExternalUrl } from '../../lib/format';
import {
  formatDisplayHost,
  getProfileInitials,
  resolveEmailContact,
} from '../../lib/textDocument';

export function AboutApp() {
  const { siteConfig } = usePortfolioData();
  const { openApp } = useWindowManager();

  const [avatarFailed, setAvatarFailed] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);

  const safeAvatarUrl = sanitizeExternalUrl(siteConfig.profile_avatar_url);
  const initials = getProfileInitials(siteConfig.profile_name);

  useEffect(() => {
    setAvatarFailed(false);
  }, [safeAvatarUrl]);

  const githubUrl = sanitizeExternalUrl(siteConfig.social_links.github);
  const linkedinUrl = sanitizeExternalUrl(siteConfig.social_links.linkedin);
  const websiteUrl = sanitizeExternalUrl(siteConfig.social_links.website);
  const emailContact = resolveEmailContact(siteConfig.social_links.email);

  const externalRows = [
    githubUrl
      ? {
          id: 'github',
          label: 'GitHub',
          subtitle: formatDisplayHost(githubUrl),
          href: githubUrl,
          icon: Github,
        }
      : null,
    linkedinUrl
      ? {
          id: 'linkedin',
          label: 'LinkedIn',
          subtitle: formatDisplayHost(linkedinUrl),
          href: linkedinUrl,
          icon: Linkedin,
        }
      : null,
    websiteUrl
      ? {
          id: 'website',
          label: 'Website',
          subtitle: formatDisplayHost(websiteUrl),
          href: websiteUrl,
          icon: Globe,
        }
      : null,
  ].filter((item): item is NonNullable<typeof item> => item !== null);

  const handleCopyEmail = async () => {
    if (!emailContact) return;
    try {
      await navigator.clipboard.writeText(emailContact.display);
      setCopiedEmail(true);
      window.setTimeout(() => setCopiedEmail(false), 2000);
    } catch {
      // Fallback: open mailto if clipboard API is unavailable
      window.location.href = emailContact.href;
    }
  };

  return (
    <div
      className="h-full overflow-y-auto px-4 py-6 @lg:px-6"
      style={{ backgroundColor: 'var(--adw-view-bg)' }}
    >
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-5">
        {/* Profile Hero Card */}
        <section className="adw-surface flex flex-col items-center gap-4 rounded-2xl p-5 text-center @md:flex-row @md:text-left">
          <div
            className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-full text-xl font-bold text-white shadow-md"
            style={{
              backgroundImage:
                'linear-gradient(145deg, var(--adw-accent) 0%, var(--adw-accent-hover) 100%)',
              border: '2px solid var(--adw-border-strong)',
            }}
          >
            {safeAvatarUrl && !avatarFailed ? (
              <img
                src={safeAvatarUrl}
                alt={siteConfig.profile_name}
                onError={() => setAvatarFailed(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <span aria-hidden="true">{initials}</span>
            )}
          </div>

          <div className="min-w-0 flex-1">
            <h2 className="text-lg font-bold tracking-tight">
              {siteConfig.profile_name}
            </h2>
            <p
              className="mt-0.5 text-xs font-medium @md:text-sm"
              style={{ color: 'var(--adw-fg-secondary)' }}
            >
              {siteConfig.profile_title}
            </p>

            {/* Cross-App Quick Actions */}
            <div className="mt-3.5 flex flex-wrap justify-center gap-2 @md:justify-start">
              <button
                type="button"
                onClick={() => openApp('projects')}
                className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-opacity hover:opacity-90"
                style={{
                  backgroundColor: 'var(--adw-accent)',
                  color: 'var(--adw-accent-fg)',
                }}
              >
                <FolderKanban className="h-3.5 w-3.5" />
                <span>Browse Projects</span>
              </button>

              <button
                type="button"
                onClick={() => openApp('documents')}
                className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors"
                style={{
                  backgroundColor: 'var(--adw-pill-bg)',
                  color: 'var(--adw-fg)',
                }}
              >
                <FileText className="h-3.5 w-3.5" />
                <span>View Resume</span>
              </button>
            </div>
          </div>
        </section>

        {/* Bio Preferences Group */}
        <section className="space-y-2">
          <h3
            className="px-1 text-[11px] font-semibold tracking-wider uppercase"
            style={{ color: 'var(--adw-fg-muted)' }}
          >
            About
          </h3>
          <div className="adw-surface rounded-2xl p-4 @md:p-5">
            <p
              className="text-xs leading-relaxed whitespace-pre-line @md:text-sm"
              style={{ color: 'var(--adw-fg-secondary)' }}
            >
              {siteConfig.profile_bio}
            </p>
          </div>
        </section>

        {/* Core Tech Stack Preferences Group */}
        {siteConfig.tech_stack.length > 0 && (
          <section className="space-y-2">
            <div className="flex items-center justify-between px-1">
              <h3
                className="text-[11px] font-semibold tracking-wider uppercase"
                style={{ color: 'var(--adw-fg-muted)' }}
              >
                Core Tech Stack
              </h3>
              <span
                className="tabular-nums text-[11px]"
                style={{ color: 'var(--adw-fg-muted)' }}
              >
                {siteConfig.tech_stack.length} technologies
              </span>
            </div>
            <div className="adw-surface rounded-2xl p-4">
              <div className="flex flex-wrap gap-2">
                {siteConfig.tech_stack.map((tech) => (
                  <span
                    key={tech}
                    className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium"
                    style={{
                      backgroundColor: 'var(--adw-pill-bg)',
                      border: '1px solid var(--adw-border)',
                      color: 'var(--adw-fg)',
                    }}
                  >
                    <Code2
                      className="h-3 w-3 opacity-75"
                      style={{ color: 'var(--adw-accent)' }}
                    />
                    {tech}
                  </span>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* Contact & Links ActionRow Group */}
        <section className="space-y-2">
          <h3
            className="px-1 text-[11px] font-semibold tracking-wider uppercase"
            style={{ color: 'var(--adw-fg-muted)' }}
          >
            Contact & Links
          </h3>

          {externalRows.length === 0 && !emailContact ? (
            <div
              className="adw-surface rounded-2xl p-4 text-xs"
              style={{ color: 'var(--adw-fg-muted)' }}
            >
              No public contact links have been configured yet.
            </div>
          ) : (
            <div
              className="adw-surface divide-y overflow-hidden rounded-2xl"
              style={{ borderColor: 'var(--adw-border)' }}
            >
              {externalRows.map((row) => {
                const Icon = row.icon;
                return (
                  <a
                    key={row.id}
                    href={row.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-black/5 dark:hover:bg-white/5"
                    style={{ borderColor: 'var(--adw-border)' }}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl"
                        style={{
                          backgroundColor: 'var(--adw-pill-bg)',
                          color: 'var(--adw-fg)',
                        }}
                      >
                        <Icon className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs font-semibold">{row.label}</div>
                        <div
                          className="truncate text-[11px]"
                          style={{ color: 'var(--adw-fg-muted)' }}
                        >
                          {row.subtitle}
                        </div>
                      </div>
                    </div>
                    <ExternalLink
                      className="h-3.5 w-3.5 shrink-0"
                      style={{ color: 'var(--adw-fg-muted)' }}
                    />
                  </a>
                );
              })}

              {emailContact && (
                <div
                  className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
                  style={{ borderColor: 'var(--adw-border)' }}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl"
                      style={{
                        backgroundColor: 'var(--adw-pill-bg)',
                        color: 'var(--adw-fg)',
                      }}
                    >
                      <Mail className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold">Email</div>
                      <div
                        className="truncate font-mono text-[11px]"
                        style={{ color: 'var(--adw-fg-muted)' }}
                      >
                        {emailContact.display}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => void handleCopyEmail()}
                      className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors"
                      style={{
                        backgroundColor: 'var(--adw-pill-bg)',
                        color: 'var(--adw-fg)',
                      }}
                    >
                      {copiedEmail ? (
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
                          <span>Copy</span>
                        </>
                      )}
                    </button>

                    <a
                      href={emailContact.href}
                      className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold transition-opacity hover:opacity-90"
                      style={{
                        backgroundColor: 'var(--adw-accent)',
                        color: 'var(--adw-accent-fg)',
                      }}
                    >
                      <span>Compose</span>
                    </a>
                  </div>
                </div>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
