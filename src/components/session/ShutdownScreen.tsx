import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Power } from 'lucide-react';
import { useSession } from '../../context/SessionContext';
import { useTheme } from '../../context/ThemeContext';
import { useWindowManager } from '../../context/WindowManagerContext';
import { GNOME_EASE } from '../../lib/adwaita';
import {
  getShutdownTimeline,
  SHUTDOWN_LOG_LINES,
} from '../../lib/sessionLifecycle';

type ShutdownStage = 'stopping' | 'powered-off';

export function ShutdownScreen() {
  const { powerOn } = useSession();
  const { animationsEnabled } = useTheme();
  const { closeAll } = useWindowManager();

  const timeline = useMemo(
    () => getShutdownTimeline(animationsEnabled),
    [animationsEnabled]
  );

  const [stage, setStage] = useState<ShutdownStage>(() =>
    timeline.skipToPoweredOff ? 'powered-off' : 'stopping'
  );
  const [visibleLines, setVisibleLines] = useState<number>(1);

  const windowsClearedRef = useRef(false);

  // Close all open desktop windows when powering off so Power On starts fresh.
  useEffect(() => {
    if (windowsClearedRef.current) return;
    windowsClearedRef.current = true;
    closeAll();
  }, [closeAll]);

  // Run Stage 1 systemd stopping sequence before settling into Powered Off.
  useEffect(() => {
    if (timeline.skipToPoweredOff) {
      setStage('powered-off');
      return;
    }

    setStage('stopping');
    setVisibleLines(1);

    const stepTimer = window.setInterval(() => {
      setVisibleLines((current) => {
        if (current >= timeline.lineCount) {
          window.clearInterval(stepTimer);
          return timeline.lineCount;
        }
        return current + 1;
      });
    }, timeline.stepIntervalMs);

    const finishTimer = window.setTimeout(() => {
      setStage('powered-off');
    }, timeline.totalDurationMs);

    return () => {
      window.clearInterval(stepTimer);
      window.clearTimeout(finishTimer);
    };
  }, [timeline]);

  return (
    <div className="flex h-full w-full items-center justify-center bg-[#0b0b0d] p-6 text-white select-none">
      <AnimatePresence mode="wait">
        {stage === 'stopping' ? (
          <motion.div
            key="shutdown-stopping"
            initial={animationsEnabled ? { opacity: 0 } : false}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: GNOME_EASE }}
            className="flex w-full max-w-lg flex-col items-center gap-6"
          >
            <div className="flex items-center gap-3">
              <span
                aria-hidden="true"
                className={`h-4 w-4 rounded-full border-2 border-white/20 border-t-white/85 ${
                  animationsEnabled ? 'animate-spin' : ''
                }`}
              />
              <span className="text-sm font-medium text-white/80">
                Shutting down GNOME Desktop…
              </span>
            </div>

            <div
              aria-live="polite"
              className="w-full rounded-2xl border border-white/10 bg-black/55 p-4 font-mono text-[11px] leading-relaxed shadow-2xl sm:text-xs"
            >
              <div className="min-h-[112px] space-y-1">
                {SHUTDOWN_LOG_LINES.slice(0, visibleLines).map((line) => (
                  <div key={line} className="flex items-start gap-2.5">
                    <span className="shrink-0 font-semibold text-white/55">
                      [
                      <span className="px-1 text-[#57e389]">OK</span>
                      ]
                    </span>
                    <span className="text-white/80">{line}</span>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="shutdown-off"
            initial={animationsEnabled ? { opacity: 0, scale: 0.96 } : false}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25, ease: GNOME_EASE }}
            className="flex flex-col items-center gap-5 text-center"
          >
            <div className="flex h-16 w-16 items-center justify-center rounded-full border border-white/12 bg-white/[0.04] text-white/70 shadow-lg">
              <Power className="h-7 w-7" />
            </div>
            <div className="max-w-xs space-y-1.5">
              <h2 className="text-lg font-semibold text-white">
                System Powered Off
              </h2>
              <p className="text-xs leading-relaxed text-white/55">
                All desktop windows were closed cleanly. Press Power On to boot
                back into the GNOME session.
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
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
