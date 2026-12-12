import { useState, type FormEvent } from 'react';
import {
  Check,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  LogOut,
  Mail,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import {
  updateAdminEmail,
  updateAdminPassword,
} from '../../../lib/adminApi';
import {
  validateEmailChange,
  validatePasswordChange,
} from '../../../lib/adminCms';
import {
  AdminStatusBanner,
  type StatusBannerMessage,
} from './AdminStatusBanner';

export function CredentialsSection() {
  const { user, signOut, refreshAuthUser } = useAuth();

  const [newEmail, setNewEmail] = useState('');
  const [emailSaving, setEmailSaving] = useState(false);
  const [emailBanner, setEmailBanner] = useState<StatusBannerMessage | null>(
    null
  );

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordBanner, setPasswordBanner] =
    useState<StatusBannerMessage | null>(null);

  const [copiedUuid, setCopiedUuid] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const handleCopyUuid = async () => {
    if (!user?.id) return;
    try {
      await navigator.clipboard.writeText(user.id);
      setCopiedUuid(true);
      window.setTimeout(() => setCopiedUuid(false), 2000);
    } catch {
      // Clipboard API unavailable
    }
  };

  const handleEmailSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setEmailBanner(null);

    const validation = validateEmailChange(newEmail, user?.email);
    if (!validation.ok) {
      setEmailBanner({ tone: 'error', text: validation.error });
      return;
    }

    setEmailSaving(true);
    const result = await updateAdminEmail(validation.email);
    setEmailSaving(false);

    if (!result.ok) {
      setEmailBanner({ tone: 'error', text: result.error });
      return;
    }

    setNewEmail('');
    await refreshAuthUser();
    setEmailBanner({ tone: 'success', text: result.data });
  };

  const handlePasswordSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setPasswordBanner(null);

    const validation = validatePasswordChange(newPassword, confirmPassword);
    if (!validation.ok) {
      setPasswordBanner({ tone: 'error', text: validation.error });
      return;
    }

    setPasswordSaving(true);
    const result = await updateAdminPassword(validation.password);
    setPasswordSaving(false);

    if (!result.ok) {
      setPasswordBanner({ tone: 'error', text: result.error });
      return;
    }

    setNewPassword('');
    setConfirmPassword('');
    setPasswordBanner({ tone: 'success', text: result.data });
  };

  const handleSignOut = async () => {
    setSigningOut(true);
    await signOut();
  };

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-base font-bold tracking-tight">
          Admin Credentials & Security
        </h2>
        <p
          className="mt-0.5 text-xs"
          style={{ color: 'var(--adw-fg-secondary)' }}
        >
          Update your login email or password safely without losing{' '}
          <code className="font-mono">public.app_admins</code> write access.
        </p>
      </div>

      {/* Verified UUID Session Summary */}
      <section className="adw-surface space-y-3 rounded-2xl p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ShieldCheck
              className="h-4 w-4 shrink-0"
              style={{ color: 'var(--adw-success)' }}
            />
            <span className="text-xs font-semibold">
              UUID-Anchored RLS Session
            </span>
          </div>
          <span
            className="rounded-full px-2.5 py-0.5 font-mono text-[10px] font-medium"
            style={{
              backgroundColor: 'var(--adw-accent-soft)',
              color: 'var(--adw-accent)',
            }}
          >
            public.is_admin() verified
          </span>
        </div>

        <div
          className="grid grid-cols-1 gap-2 rounded-xl p-3 text-xs @md:grid-cols-2"
          style={{
            backgroundColor: 'var(--adw-window-bg)',
            border: '1px solid var(--adw-border)',
          }}
        >
          <div className="min-w-0">
            <div
              className="text-[10px] font-semibold tracking-wider uppercase"
              style={{ color: 'var(--adw-fg-muted)' }}
            >
              Current Login Email
            </div>
            <div className="mt-0.5 truncate font-mono text-xs">
              {user?.email ?? '—'}
            </div>
          </div>

          <div className="min-w-0">
            <div
              className="text-[10px] font-semibold tracking-wider uppercase"
              style={{ color: 'var(--adw-fg-muted)' }}
            >
              Admin User UUID
            </div>
            <div className="mt-0.5 flex items-center gap-1.5">
              <span className="truncate font-mono text-[11px]">
                {user?.id ?? '—'}
              </span>
              {user?.id && (
                <button
                  type="button"
                  onClick={() => void handleCopyUuid()}
                  aria-label="Copy Admin UUID"
                  className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md"
                  style={{
                    backgroundColor: 'var(--adw-pill-bg)',
                    color: copiedUuid
                      ? 'var(--adw-success)'
                      : 'var(--adw-fg-muted)',
                  }}
                >
                  {copiedUuid ? (
                    <Check className="h-3 w-3" />
                  ) : (
                    <Copy className="h-3 w-3" />
                  )}
                </button>
              )}
            </div>
          </div>
        </div>

        {user?.new_email && (
          <AdminStatusBanner
            banner={{
              tone: 'info',
              text: `Pending email change to ${user.new_email}. Check your inbox to confirm the update.`,
            }}
          />
        )}
      </section>

      {/* Update Login Email */}
      <form
        onSubmit={(event) => void handleEmailSubmit(event)}
        className="adw-surface space-y-3 rounded-2xl p-4"
      >
        <div className="flex items-center gap-2">
          <Mail
            className="h-4 w-4"
            style={{ color: 'var(--adw-accent)' }}
          />
          <h3 className="text-xs font-semibold">Change Login Email</h3>
        </div>

        <p
          className="text-[11px] leading-relaxed"
          style={{ color: 'var(--adw-fg-secondary)' }}
        >
          Supabase sends a confirmation link to the new address. Because write
          permissions are tied to your immutable User UUID, changing your email
          never interrupts CMS access.
        </p>

        <AdminStatusBanner
          banner={emailBanner}
          onDismiss={() => setEmailBanner(null)}
        />

        <div className="flex flex-col gap-2.5 @md:flex-row">
          <input
            type="email"
            value={newEmail}
            onChange={(event) => setNewEmail(event.target.value)}
            placeholder="new-admin@example.com"
            aria-label="New login email"
            autoComplete="email"
            className="adw-input min-w-0 flex-1 rounded-xl px-3 py-2 text-xs"
          />
          <button
            type="submit"
            disabled={emailSaving || !newEmail.trim()}
            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition-opacity hover:opacity-90 disabled:opacity-45"
            style={{
              backgroundColor: 'var(--adw-accent)',
              color: 'var(--adw-accent-fg)',
            }}
          >
            {emailSaving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            <span>{emailSaving ? 'Updating…' : 'Update Email'}</span>
          </button>
        </div>
      </form>

      {/* Update Password */}
      <form
        onSubmit={(event) => void handlePasswordSubmit(event)}
        className="adw-surface space-y-3 rounded-2xl p-4"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <KeyRound
              className="h-4 w-4"
              style={{ color: 'var(--adw-accent)' }}
            />
            <h3 className="text-xs font-semibold">Change Password</h3>
          </div>

          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium"
            style={{
              backgroundColor: 'var(--adw-pill-bg)',
              color: 'var(--adw-fg-secondary)',
            }}
          >
            {showPassword ? (
              <>
                <EyeOff className="h-3 w-3" />
                <span>Hide</span>
              </>
            ) : (
              <>
                <Eye className="h-3 w-3" />
                <span>Show</span>
              </>
            )}
          </button>
        </div>

        <AdminStatusBanner
          banner={passwordBanner}
          onDismiss={() => setPasswordBanner(null)}
        />

        <div className="grid grid-cols-1 gap-3 @md:grid-cols-2">
          <label className="block space-y-1">
            <span className="text-xs font-medium">New Password</span>
            <input
              type={showPassword ? 'text' : 'password'}
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
              placeholder="Minimum 8 characters"
              autoComplete="new-password"
              className="adw-input w-full rounded-xl px-3 py-2 text-xs"
            />
          </label>

          <label className="block space-y-1">
            <span className="text-xs font-medium">Confirm Password</span>
            <input
              type={showPassword ? 'text' : 'password'}
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              placeholder="Re-enter new password"
              autoComplete="new-password"
              className="adw-input w-full rounded-xl px-3 py-2 text-xs"
            />
          </label>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={passwordSaving || !newPassword || !confirmPassword}
            className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition-opacity hover:opacity-90 disabled:opacity-45"
            style={{
              backgroundColor: 'var(--adw-accent)',
              color: 'var(--adw-accent-fg)',
            }}
          >
            {passwordSaving && (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            )}
            <span>{passwordSaving ? 'Updating…' : 'Update Password'}</span>
          </button>
        </div>
      </form>

      {/* Sign Out Card */}
      <section className="adw-surface flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
        <div>
          <div className="text-xs font-semibold">End Administrator Session</div>
          <p
            className="mt-0.5 text-[11px]"
            style={{ color: 'var(--adw-fg-muted)' }}
          >
            Signs out of Supabase Auth and immediately closes the Admin Panel.
          </p>
        </div>

        <button
          type="button"
          disabled={signingOut}
          onClick={() => void handleSignOut()}
          className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
          style={{ backgroundColor: 'var(--adw-destructive)' }}
        >
          {signingOut ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <LogOut className="h-3.5 w-3.5" />
          )}
          <span>{signingOut ? 'Signing Out…' : 'Sign Out'}</span>
        </button>
      </section>
    </div>
  );
}
