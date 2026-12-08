import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Lock, MonitorOff, Power, ShieldCheck, Unlock } from 'lucide-react';
import { usePortfolioData } from '../../context/PortfolioDataContext';
import { useSession } from '../../context/SessionContext';
import { useClock } from '../../hooks/useClock';
import { GNOME_EASE } from '../../lib/adwaita';
import { DEFAULT_WALLPAPER_URL } from '../../lib/defaults';
import {
  formatLockClock,
  formatLockDate,
  sanitizeExternalUrl,
} from '../../lib/format';
import { BootSplash } from '../session/BootSplash';

export function SessionOverlay() {
  const { sessionState, lockMode, unlockToDesktop, wake, powerOn } =
    useSession();
  const { siteConfig } = usePortfolioData();
  const now = useClock(15_000);

  const wallpaperUrl =
    sanitizeExternalUrl(siteConfig.wallpaper_url) ?? DEFAULT_WALLPAPER_URL;

  useEffect(() => {
    if (sessionState !== 'sleeping') return;
    const handleWakeKey = () => wake();
    window.addEventListener('keydown', handleWakeKey);
    return () => window.removeEventListener('keydown', handleWakeKey);
  }, [sessionState, wake]);

  const showOverlay =
    sessionState === 'booting' ||
    sessionState === 'locked' ||
    sessionState === 'sleeping' ||
    sessionState === 'shutdown';

  return (
    <AnimatePresence mode="wait">
      {showOverlay && (
        <motion.div
          key={sessionState}
          role="dialog"
          aria-modal="true"
          aria-label={`Session ${sessionState}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22, ease: GNOME_EASE }}
          onClick={sessionState === 'sleeping' ? wake : undefined}
          className={`fixed inset-0 z-[3000] flex flex-col items-center justify-center text-white ${
            sessionState === 'booting' ? 'bg-[#0d0e11]' : 'p-6'
          } ${sessionState === 'sleeping' ? 'cursor-pointer bg-black' : ''} ${
            sessionState === 'shutdown' ? 'bg-[#0b0b0d]' : ''
          }`}
          style={
            sessionState === 'locked'
              ? {
                  backgroundImage: `url(${wallpaperUrl})`,
                  backgroundSize: 'cover',
                  backgroundPosition: 'center',
                }
              : undefined
          }
        >
          {sessionState === 'booting' && <BootSplash />}
          {sessionState === 'locked' && (
            <>
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-black/55 backdrop-blur-2xl"
              />
              <div className="relative z-10 flex w-full max-w-sm flex-col items-center text-center">
                <div className="text-6xl font-light tracking-tight tabular-nums sm:text-7xl">
                  {formatLockClock(now)}
                </div>
                <p className="mt-2 text-base font-medium text-white/80">
                  {formatLockDate(now)}
                </p>

                <div className="shell-popover mt-8 w-full space-y-4 rounded-2xl p-5 shadow-2xl">
                  <div className="flex flex-col items-center gap-2">
                    <div
                      className="flex h-12 w-12 items-center justify-center rounded-full text-white"
                      style={{ backgroundColor: 'var(--adw-accent)' }}
                    >
                      {lockMode === 'admin' ? (
                        <ShieldCheck className="h-6 w-6" />
                      ) : (
                        <Lock className="h-5 w-5" />
                      )}
                    </div>
                    <div>
                      <h2 className="text-sm font-semibold">
                        {lockMode === 'admin'
                          ? 'Administrator Sign-In'
                          : siteConfig.profile_name}
                      </h2>
                      <p className="mt-0.5 text-xs text-white/65">
                        {lockMode === 'admin'
                          ? 'Full GDM credential login arrives in the next phase.'
                          : 'Session locked — placeholder overlay for Phase 2.0.2.'}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={unlockToDesktop}
                    className="flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-92"
                    style={{ backgroundColor: 'var(--adw-accent)' }}
                  >
                    <Unlock className="h-4 w-4" />
                    <span>Unlock to Desktop</span>
                  </button>
                </div>
              </div>
            </>
          )}

          {sessionState === 'sleeping' && (
            <div className="flex flex-col items-center gap-4 text-center select-none">
              <MonitorOff className="h-10 w-10 text-white/45" />
              <div className="text-5xl font-light tracking-tight text-white/85 tabular-nums">
                {formatLockClock(now)}
              </div>
              <p className="text-sm text-white/55">
                Display sleeping — click anywhere or press any key to wake
              </p>
            </div>
          )}

          {sessionState === 'shutdown' && (
            <div className="flex flex-col items-center gap-5 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-full border border-white/12 bg-white/5 text-white/70">
                <Power className="h-7 w-7" />
              </div>
              <div className="space-y-1">
                <h2 className="text-lg font-semibold text-white">
                  System Powered Off
                </h2>
                <p className="text-xs text-white/55">
                  Press Power On to return to the GNOME desktop session.
                </p>
              </div>
              <button
                type="button"
                onClick={powerOn}
                className="flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-92"
                style={{ backgroundColor: 'var(--adw-accent)' }}
              >
                <Power className="h-4 w-4" />
                <span>Power On</span>
              </button>
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
