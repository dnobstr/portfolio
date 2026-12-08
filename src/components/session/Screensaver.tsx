import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { MonitorOff } from 'lucide-react';
import { usePortfolioData } from '../../context/PortfolioDataContext';
import { useSession } from '../../context/SessionContext';
import { useTheme } from '../../context/ThemeContext';
import { useClock } from '../../hooks/useClock';
import { formatLockClock, formatLockDate } from '../../lib/format';
import {
  hasExceededWakeDistance,
  resolveScreensaverMedia,
  SCREENSAVER_WAKE_GRACE_MS,
  type PointerPoint,
} from '../../lib/sessionLifecycle';

const OLED_DRIFT_OFFSETS: ReadonlyArray<{ x: number; y: number }> = [
  { x: 0, y: 0 },
  { x: -48, y: -28 },
  { x: 52, y: -22 },
  { x: 40, y: 34 },
  { x: -44, y: 26 },
];

export function Screensaver() {
  const { siteConfig } = usePortfolioData();
  const { wake } = useSession();
  const { animationsEnabled } = useTheme();
  const now = useClock(15_000);

  const [mediaFailed, setMediaFailed] = useState(false);
  const [driftIndex, setDriftIndex] = useState(0);

  const wokenRef = useRef(false);
  const pointerOriginRef = useRef<PointerPoint | null>(null);

  const resolvedMedia = useMemo(
    () =>
      resolveScreensaverMedia(
        siteConfig.screensaver_url,
        siteConfig.screensaver_type
      ),
    [siteConfig.screensaver_url, siteConfig.screensaver_type]
  );

  useEffect(() => {
    setMediaFailed(false);
  }, [resolvedMedia?.url]);

  const triggerWake = useCallback(() => {
    if (wokenRef.current) return;
    wokenRef.current = true;
    wake();
  }, [wake]);

  // Wake immediately on keydown; enable deliberate pointer-move wake after grace period.
  useEffect(() => {
    wokenRef.current = false;
    pointerOriginRef.current = null;

    const handleKeyDown = () => {
      triggerWake();
    };

    const handlePointerMove = (event: PointerEvent) => {
      const current: PointerPoint = { x: event.clientX, y: event.clientY };
      if (!pointerOriginRef.current) {
        pointerOriginRef.current = current;
        return;
      }

      if (hasExceededWakeDistance(pointerOriginRef.current, current)) {
        triggerWake();
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    const graceTimer = window.setTimeout(() => {
      window.addEventListener('pointermove', handlePointerMove, {
        passive: true,
      });
    }, SCREENSAVER_WAKE_GRACE_MS);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.clearTimeout(graceTimer);
      window.removeEventListener('pointermove', handlePointerMove);
    };
  }, [triggerWake]);

  // Periodically drift the ambient clock for OLED-safe visual motion.
  useEffect(() => {
    if (!animationsEnabled) {
      setDriftIndex(0);
      return;
    }

    const driftTimer = window.setInterval(() => {
      setDriftIndex((current) => (current + 1) % OLED_DRIFT_OFFSETS.length);
    }, 18_000);

    return () => window.clearInterval(driftTimer);
  }, [animationsEnabled]);

  const showMedia = Boolean(resolvedMedia && !mediaFailed);
  const driftOffset = animationsEnabled
    ? OLED_DRIFT_OFFSETS[driftIndex]
    : OLED_DRIFT_OFFSETS[0];

  return (
    <div
      onClick={triggerWake}
      className="relative flex h-full w-full cursor-pointer items-center justify-center overflow-hidden bg-black text-white select-none"
    >
      {showMedia && resolvedMedia ? (
        <>
          {resolvedMedia.mediaType === 'video' ? (
            <video
              src={resolvedMedia.url}
              autoPlay
              loop
              muted
              playsInline
              onError={() => setMediaFailed(true)}
              className="h-full w-full object-cover"
            />
          ) : (
            <img
              src={resolvedMedia.url}
              alt="Desktop screensaver"
              onError={() => setMediaFailed(true)}
              className="h-full w-full object-cover"
              draggable={false}
            />
          )}

          {/* Subtle bottom-left clock & wake pill over media */}
          <div className="pointer-events-none absolute right-6 bottom-6 left-6 flex flex-wrap items-end justify-between gap-4">
            <div className="rounded-2xl border border-white/12 bg-black/55 px-4 py-2.5 backdrop-blur-xl">
              <div className="text-3xl font-light tracking-tight tabular-nums">
                {formatLockClock(now)}
              </div>
              <div className="text-xs font-medium text-white/75">
                {formatLockDate(now)}
              </div>
            </div>

            <span className="rounded-full border border-white/10 bg-black/45 px-3 py-1 text-[11px] text-white/65 backdrop-blur-md">
              Move pointer, click, or press any key to wake
            </span>
          </div>
        </>
      ) : (
        <>
          {/* Animated dark ambient gradient fallback */}
          <motion.div
            aria-hidden="true"
            animate={
              animationsEnabled
                ? {
                    scale: [1, 1.08, 1],
                    opacity: [0.35, 0.55, 0.35],
                  }
                : { opacity: 0.35 }
            }
            transition={{
              duration: 14,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(circle at 35% 35%, var(--adw-accent-soft) 0%, transparent 48%), radial-gradient(circle at 70% 68%, rgba(255, 255, 255, 0.06) 0%, transparent 46%)',
            }}
          />

          {/* Gently drifting OLED-safe clock */}
          <motion.div
            animate={{ x: driftOffset.x, y: driftOffset.y }}
            transition={
              animationsEnabled
                ? { duration: 3.5, ease: 'easeInOut' }
                : { duration: 0 }
            }
            className="relative z-10 flex flex-col items-center gap-3 px-6 text-center"
          >
            <MonitorOff className="h-7 w-7 text-white/35" />
            <div className="text-7xl font-light tracking-tight text-white/90 tabular-nums sm:text-8xl">
              {formatLockClock(now)}
            </div>
            <p className="text-base font-medium text-white/65">
              {formatLockDate(now)}
            </p>
            <p className="mt-3 text-xs text-white/40">
              Move pointer, click, or press any key to wake
            </p>
          </motion.div>
        </>
      )}
    </div>
  );
}
