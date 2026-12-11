import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Info,
  X,
} from 'lucide-react';

export type BannerTone = 'success' | 'error' | 'warning' | 'info';

export interface StatusBannerMessage {
  tone: BannerTone;
  text: string;
}

interface AdminStatusBannerProps {
  banner: StatusBannerMessage | null;
  onDismiss?: () => void;
}

const TONE_META: Record<
  BannerTone,
  {
    icon: typeof CheckCircle2;
    accentVar: string;
    role: 'status' | 'alert';
  }
> = {
  success: {
    icon: CheckCircle2,
    accentVar: 'var(--adw-success)',
    role: 'status',
  },
  error: {
    icon: AlertCircle,
    accentVar: 'var(--adw-destructive)',
    role: 'alert',
  },
  warning: {
    icon: AlertTriangle,
    accentVar: 'var(--adw-warning)',
    role: 'status',
  },
  info: {
    icon: Info,
    accentVar: 'var(--adw-accent)',
    role: 'status',
  },
};

export function AdminStatusBanner({
  banner,
  onDismiss,
}: AdminStatusBannerProps) {
  if (!banner) return null;

  const meta = TONE_META[banner.tone];
  const Icon = meta.icon;

  return (
    <div
      role={meta.role}
      className="adw-surface flex items-start justify-between gap-3 rounded-xl px-3.5 py-2.5 text-xs"
      style={{
        borderLeft: `3px solid ${meta.accentVar}`,
      }}
    >
      <div className="flex min-w-0 items-start gap-2.5">
        <Icon
          className="mt-0.5 h-4 w-4 shrink-0"
          style={{ color: meta.accentVar }}
        />
        <p className="leading-relaxed" style={{ color: 'var(--adw-fg)' }}>
          {banner.text}
        </p>
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss message"
          className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full transition-colors hover:bg-black/10 dark:hover:bg-white/10"
          style={{ color: 'var(--adw-fg-muted)' }}
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
}
