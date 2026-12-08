import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { MonitorOff, Power } from 'lucide-react';
import { useSession } from '../../context/SessionContext';
import { useClock } from '../../hooks/useClock';
import { GNOME_EASE } from '../../lib/adwaita';
import { formatLockClock } from '../../lib/format';
import { BootSplash } from '../session/BootSplash';
import { GdmLockscreen } from '../session/GdmLockscreen';

export function SessionOverlay() {
  const { sessionState, wake, powerOn } = useSession();
  const now = useClock(15_000);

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

  const isFullBleedComponent =
    sessionState === 'booting' || sessionState === 'locked';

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
            isFullBleedComponent ? '' : 'p-6'
          } ${sessionState === 'booting' ? 'bg-[#0d0e11]' : ''} ${
            sessionState === 'sleeping' ? 'cursor-pointer bg-black' : ''
          } ${sessionState === 'shutdown' ? 'bg-[#0b0b0d]' : ''}`}
        >
          {sessionState === 'booting' && <BootSplash />}
          {sessionState === 'locked' && <GdmLockscreen />}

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
