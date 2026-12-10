import { AnimatePresence, motion } from 'framer-motion';
import { useSession } from '../../context/SessionContext';
import { GNOME_EASE } from '../../lib/adwaita';
import { BootSplash } from '../session/BootSplash';
import { GdmLockscreen } from '../session/GdmLockscreen';
import { Screensaver } from '../session/Screensaver';
import { ShutdownScreen } from '../session/ShutdownScreen';

export function SessionOverlay() {
  const { sessionState } = useSession();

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
          className="fixed inset-0 z-[3000] h-full w-full text-white"
        >
          {sessionState === 'booting' && <BootSplash />}
          {sessionState === 'locked' && <GdmLockscreen />}
          {sessionState === 'sleeping' && <Screensaver />}
          {sessionState === 'shutdown' && <ShutdownScreen />}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
