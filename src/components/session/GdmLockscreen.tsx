import { useEffect, useRef, useState, type FormEvent } from 'react';
import { AnimatePresence, motion, type PanInfo } from 'framer-motion';
import {
  AlertCircle,
  ChevronUp,
  Eye,
  EyeOff,
  Loader2,
  LogOut,
  ShieldCheck,
  Unlock,
  User,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { usePortfolioData } from '../../context/PortfolioDataContext';
import { useSession } from '../../context/SessionContext';
import { useTheme } from '../../context/ThemeContext';
import { useWindowManager } from '../../context/WindowManagerContext';
import { useClock } from '../../hooks/useClock';
import { GNOME_EASE } from '../../lib/adwaita';
import { DEFAULT_WALLPAPER_URL } from '../../lib/defaults';
import {
  formatLockClock,
  formatLockDate,
  sanitizeExternalUrl,
} from '../../lib/format';
import { isSupabaseConfigured } from '../../lib/supabase';
import type { LockMode } from '../../types/session';

function getInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'G';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function GdmLockscreen() {
  const { lockMode, unlockToDesktop } = useSession();
  const { siteConfig } = usePortfolioData();
  const { user, isAdmin, signInAsAdmin, signOut } = useAuth();
  const { openApp } = useWindowManager();
  const { animationsEnabled } = useTheme();
  const now = useClock(15_000);

  const [shieldRaised, setShieldRaised] = useState<boolean>(
    lockMode === 'admin'
  );
  const [selectedUser, setSelectedUser] = useState<LockMode>(lockMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [avatarFailed, setAvatarFailed] = useState(false);

  const emailInputRef = useRef<HTMLInputElement | null>(null);

  const wallpaperUrl =
    sanitizeExternalUrl(siteConfig.wallpaper_url) ?? DEFAULT_WALLPAPER_URL;
  const avatarUrl = sanitizeExternalUrl(siteConfig.profile_avatar_url);

  useEffect(() => {
    setSelectedUser(lockMode);
    setShieldRaised(lockMode === 'admin');
    setErrorMessage(null);
  }, [lockMode]);

  useEffect(() => {
    setAvatarFailed(false);
  }, [avatarUrl]);

  // Auto-focus email field when entering the Admin credential form.
  useEffect(() => {
    if (shieldRaised && selectedUser === 'admin' && !isAdmin && isSupabaseConfigured) {
      const frame = window.requestAnimationFrame(() => {
        emailInputRef.current?.focus();
      });
      return () => window.cancelAnimationFrame(frame);
    }
  }, [shieldRaised, selectedUser, isAdmin]);

  // Keyboard shortcuts: raise shield with Space/Enter/ArrowUp; lower with Escape.
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (!shieldRaised) {
        if (
          event.key === ' ' ||
          event.key === 'Enter' ||
          event.key === 'ArrowUp'
        ) {
          event.preventDefault();
          setShieldRaised(true);
        }
        return;
      }

      if (event.key === 'Escape' && !submitting) {
        event.preventDefault();
        setErrorMessage(null);
        setShieldRaised(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [shieldRaised, submitting]);

  const handleShieldDragEnd = (
    _event: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo
  ) => {
    if (info.offset.y < -56 || info.velocity.y < -280) {
      setShieldRaised(true);
    }
  };

  const handleSelectUser = (nextUser: LockMode) => {
    setSelectedUser(nextUser);
    setErrorMessage(null);
  };

  const handleUnlockAdminPanel = () => {
    unlockToDesktop();
    openApp('admin');
  };

  const handleAdminSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;

    setErrorMessage(null);
    setSubmitting(true);

    try {
      const result = await signInAsAdmin(email, password);
      if (!result.ok) {
        setErrorMessage(result.error ?? 'Authentication failed.');
        return;
      }

      setPassword('');
      unlockToDesktop();
      openApp('admin');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="relative flex h-full w-full items-center justify-center overflow-hidden text-white"
      style={{
        backgroundImage: `url(${wallpaperUrl})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }}
    >
      {/* Frosted dark wallpaper scrim */}
      <div
        aria-hidden="true"
        className={`absolute inset-0 transition-all duration-300 ${
          shieldRaised
            ? 'bg-black/62 backdrop-blur-2xl'
            : 'bg-black/48 backdrop-blur-xl'
        }`}
      />

      <AnimatePresence mode="wait">
        {!shieldRaised ? (
          /* Step 1: Authentic GNOME Shield Curtain */
          <motion.div
            key="gdm-shield"
            role="button"
            tabIndex={0}
            aria-label="Raise lockscreen shield to sign in"
            drag="y"
            dragConstraints={{ top: -220, bottom: 0 }}
            dragElastic={0.14}
            dragSnapToOrigin
            onDragEnd={handleShieldDragEnd}
            onClick={() => setShieldRaised(true)}
            initial={animationsEnabled ? { opacity: 0, y: 18 } : false}
            animate={{ opacity: 1, y: 0 }}
            exit={animationsEnabled ? { opacity: 0, y: -120 } : { opacity: 0 }}
            transition={{ duration: 0.28, ease: GNOME_EASE }}
            className="relative z-10 flex h-full w-full cursor-grab flex-col items-center justify-between px-6 py-12 text-center select-none active:cursor-grabbing"
          >
            <div className="h-4" />

            <div className="flex flex-col items-center">
              <div className="text-7xl font-light tracking-tight tabular-nums drop-shadow-[0_6px_28px_rgba(0,0,0,0.45)] sm:text-8xl">
                {formatLockClock(now)}
              </div>
              <p className="mt-3 text-lg font-medium text-white/85 drop-shadow">
                {formatLockDate(now)}
              </p>
            </div>

            <div className="flex flex-col items-center gap-1.5 text-white/75">
              <motion.div
                animate={
                  animationsEnabled ? { y: [0, -5, 0] } : undefined
                }
                transition={{
                  duration: 2.2,
                  repeat: Infinity,
                  ease: 'easeInOut',
                }}
              >
                <ChevronUp className="h-5 w-5" />
              </motion.div>
              <span className="text-xs font-medium tracking-wide text-white/70">
                Click, swipe up, or press Space to unlock
              </span>
            </div>
          </motion.div>
        ) : (
          /* Step 2: GDM User Switcher & Login Form */
          <motion.div
            key="gdm-login"
            initial={animationsEnabled ? { opacity: 0, y: 24, scale: 0.98 } : false}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={animationsEnabled ? { opacity: 0, y: 16, scale: 0.98 } : { opacity: 0 }}
            transition={{ duration: 0.24, ease: GNOME_EASE }}
            className="relative z-10 flex w-full max-w-sm flex-col items-center px-4"
          >
            {/* Compact top clock */}
            <div className="mb-6 text-center select-none">
              <div className="text-4xl font-light tracking-tight tabular-nums sm:text-5xl">
                {formatLockClock(now)}
              </div>
              <p className="mt-1 text-xs font-medium text-white/70">
                {formatLockDate(now)}
              </p>
            </div>

            <div className="shell-popover w-full space-y-5 rounded-3xl p-5 shadow-2xl">
              {/* Guest / Administrator Segmented Switcher */}
              <div
                role="tablist"
                aria-label="Lockscreen user accounts"
                className="grid grid-cols-2 gap-1 rounded-xl bg-white/8 p-1"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={selectedUser === 'guest'}
                  onClick={() => handleSelectUser('guest')}
                  className={`flex items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    selectedUser === 'guest'
                      ? 'text-white shadow-sm'
                      : 'text-white/65 hover:text-white/90'
                  }`}
                  style={
                    selectedUser === 'guest'
                      ? { backgroundColor: 'var(--adw-accent)' }
                      : undefined
                  }
                >
                  <User className="h-3.5 w-3.5" />
                  <span>Guest</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={selectedUser === 'admin'}
                  onClick={() => handleSelectUser('admin')}
                  className={`flex items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    selectedUser === 'admin'
                      ? 'text-white shadow-sm'
                      : 'text-white/65 hover:text-white/90'
                  }`}
                  style={
                    selectedUser === 'admin'
                      ? { backgroundColor: 'var(--adw-accent)' }
                      : undefined
                  }
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  <span>Administrator</span>
                </button>
              </div>

              {selectedUser === 'guest' ? (
                <div className="space-y-4 text-center">
                  <div className="flex flex-col items-center gap-2.5">
                    {avatarUrl && !avatarFailed ? (
                      <img
                        src={avatarUrl}
                        alt={siteConfig.profile_name}
                        onError={() => setAvatarFailed(true)}
                        className="h-16 w-16 rounded-full border-2 border-white/20 object-cover shadow-lg"
                      />
                    ) : (
                      <div
                        className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-white/15 text-lg font-semibold text-white shadow-lg"
                        style={{ backgroundColor: 'var(--adw-accent)' }}
                      >
                        {getInitials(siteConfig.profile_name)}
                      </div>
                    )}

                    <div>
                      <h2 className="text-base font-semibold tracking-tight text-white">
                        {siteConfig.profile_name}
                      </h2>
                      <p className="mt-0.5 text-xs text-white/65">
                        {siteConfig.profile_title}
                      </p>
                      {isAdmin && (
                        <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300">
                          <ShieldCheck className="h-3 w-3" />
                          Admin Session Active
                        </span>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={unlockToDesktop}
                    className="flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-92"
                    style={{ backgroundColor: 'var(--adw-accent)' }}
                  >
                    <Unlock className="h-4 w-4" />
                    <span>Unlock Desktop</span>
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex flex-col items-center gap-2 text-center">
                    <div
                      className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-white/15 text-white shadow-lg"
                      style={{ backgroundColor: 'var(--adw-accent)' }}
                    >
                      <ShieldCheck className="h-7 w-7" />
                    </div>
                    <div>
                      <h2 className="text-base font-semibold tracking-tight text-white">
                        Administrator
                      </h2>
                      <p className="mt-0.5 text-xs text-white/65">
                        {isAdmin
                          ? 'Verified UUID administrator session'
                          : 'Sign in with Supabase admin credentials'}
                      </p>
                    </div>
                  </div>

                  {!isSupabaseConfigured ? (
                    <div className="space-y-3">
                      <div className="flex items-start gap-2.5 rounded-xl border border-amber-400/25 bg-amber-500/12 p-3 text-left text-xs text-amber-100">
                        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
                        <span>
                          Supabase is not configured in this environment. Set{' '}
                          <code className="font-mono text-[11px]">
                            VITE_SUPABASE_URL
                          </code>{' '}
                          and{' '}
                          <code className="font-mono text-[11px]">
                            VITE_SUPABASE_ANON_KEY
                          </code>{' '}
                          to enable admin login.
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleSelectUser('guest')}
                        className="w-full rounded-xl bg-white/10 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-white/16"
                      >
                        Switch to Guest
                      </button>
                    </div>
                  ) : isAdmin ? (
                    <div className="space-y-2.5">
                      {user?.email && (
                        <div className="rounded-xl border border-white/10 bg-white/6 px-3 py-2 text-center font-mono text-xs text-white/85">
                          {user.email}
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={handleUnlockAdminPanel}
                        className="flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-92"
                        style={{ backgroundColor: 'var(--adw-accent)' }}
                      >
                        <Unlock className="h-4 w-4" />
                        <span>Unlock &amp; Open Admin Panel</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void signOut()}
                        className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-white/8 px-4 py-2 text-xs font-medium text-white/80 transition-colors hover:bg-white/14"
                      >
                        <LogOut className="h-3.5 w-3.5" />
                        <span>Sign Out</span>
                      </button>
                    </div>
                  ) : (
                    <form onSubmit={handleAdminSubmit} className="space-y-3">
                      <div className="space-y-1">
                        <label
                          htmlFor="gdm-admin-email"
                          className="block text-[11px] font-medium text-white/75"
                        >
                          Email
                        </label>
                        <input
                          ref={emailInputRef}
                          id="gdm-admin-email"
                          type="email"
                          required
                          autoComplete="username"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="admin@example.com"
                          disabled={submitting}
                          className="w-full rounded-xl border border-white/15 bg-black/35 px-3 py-2 text-sm text-white placeholder:text-white/40 focus:border-[var(--adw-accent)] focus:ring-2 focus:ring-[var(--adw-accent-soft)] focus:outline-none disabled:opacity-60"
                        />
                      </div>

                      <div className="space-y-1">
                        <label
                          htmlFor="gdm-admin-password"
                          className="block text-[11px] font-medium text-white/75"
                        >
                          Password
                        </label>
                        <div className="relative">
                          <input
                            id="gdm-admin-password"
                            type={showPassword ? 'text' : 'password'}
                            required
                            autoComplete="current-password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="Enter password"
                            disabled={submitting}
                            className="w-full rounded-xl border border-white/15 bg-black/35 py-2 pr-10 pl-3 text-sm text-white placeholder:text-white/40 focus:border-[var(--adw-accent)] focus:ring-2 focus:ring-[var(--adw-accent-soft)] focus:outline-none disabled:opacity-60"
                          />
                          <button
                            type="button"
                            aria-label={
                              showPassword ? 'Hide password' : 'Show password'
                            }
                            onClick={() => setShowPassword((prev) => !prev)}
                            className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-md p-1 text-white/55 transition-colors hover:text-white/90"
                          >
                            {showPassword ? (
                              <EyeOff className="h-4 w-4" />
                            ) : (
                              <Eye className="h-4 w-4" />
                            )}
                          </button>
                        </div>
                      </div>

                      {errorMessage && (
                        <div
                          role="alert"
                          className="flex items-start gap-2 rounded-xl border border-red-400/30 bg-red-500/18 px-3 py-2 text-xs text-red-100"
                        >
                          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-red-300" />
                          <span>{errorMessage}</span>
                        </div>
                      )}

                      <button
                        type="submit"
                        disabled={submitting}
                        className="flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-92 disabled:opacity-65"
                        style={{ backgroundColor: 'var(--adw-accent)' }}
                      >
                        {submitting ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" />
                            <span>Verifying Admin…</span>
                          </>
                        ) : (
                          <>
                            <Unlock className="h-4 w-4" />
                            <span>Sign In &amp; Unlock</span>
                          </>
                        )}
                      </button>
                    </form>
                  )}
                </div>
              )}

              {/* Subtle back-to-shield action */}
              <div className="border-t border-white/10 pt-3 text-center">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => {
                    setErrorMessage(null);
                    setShieldRaised(false);
                  }}
                  className="text-[11px] font-medium text-white/55 transition-colors hover:text-white/85 disabled:opacity-40"
                >
                  Lower lock shield (Esc)
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
