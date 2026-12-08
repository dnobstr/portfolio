import { AnimatePresence, motion } from 'framer-motion';
import { Power } from 'lucide-react';
import { useSession } from '../../context/SessionContext';
import { GNOME_EASE } from '../../lib/adwaita';
import { BootSplash } from '../session/BootSplash';
import { GdmLockscreen } from '../session/GdmLockscreen';
import { Screensaver } from '../session/Screensaver';

export function SessionOverlay() {
  const { sessionState, powerOn } = useSession();

  const showOverlay =
    sessionState === 'booting' ||
    sessionState === 'locked' ||
    sessionState === 'sleeping' ||
    sessionState === 'shutdown';

  const isFullBleedComponent =
    sessionState === 'booting' ||
    sessionState === 'locked' ||
    sessionState === 'sleeping';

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
          className={`fixed inset-0 z-[3000] flex flex-col items-center justify-center text-white ${
            isFullBleedComponent ? '' : 'p-6'
          } ${sessionState === 'booting' ? 'bg-[#0d0e11]' : ''} ${
            sessionState === 'sleeping' ? 'bg-black' : ''
          } ${sessionState === 'shutdown' ? 'bg-[#0b0b0d]' : ''}`}
        >
          {sessionState === 'booting' && <BootSplash />}
          {sessionState === 'locked' && <GdmLockscreen />}
          {sessionState === 'sleeping' && <Screensaver />}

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
