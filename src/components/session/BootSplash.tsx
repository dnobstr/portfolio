import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { usePortfolioData } from '../../context/PortfolioDataContext';
import { useSession } from '../../context/SessionContext';
import { useTheme } from '../../context/ThemeContext';
import { GNOME_EASE } from '../../lib/adwaita';
import { DEFAULT_BOOT_LOGO_URL } from '../../lib/defaults';
import { sanitizeExternalUrl } from '../../lib/format';
import { BOOT_LOG_LINES, getBootTimeline } from '../../lib/sessionLifecycle';

export function BootSplash() {
  const { siteConfig } = usePortfolioData();
  const { completeBoot } = useSession();
  const { animationsEnabled } = useTheme();

  const timeline = useMemo(
    () => getBootTimeline(animationsEnabled),
    [animationsEnabled]
  );

  const [visibleLines, setVisibleLines] = useState<number>(() =>
    timeline.revealAllImmediately ? timeline.lineCount : 1
  );
  const [logoFailed, setLogoFailed] = useState(false);

  const completedRef = useRef(false);

  const configuredLogoUrl = sanitizeExternalUrl(siteConfig.boot_logo_url);
  const logoSrc =
    !logoFailed && configuredLogoUrl ? configuredLogoUrl : DEFAULT_BOOT_LOGO_URL;

  useEffect(() => {
    setLogoFailed(false);
  }, [configuredLogoUrl]);

  const finishBoot = useCallback(() => {
    if (completedRef.current) return;
    completedRef.current = true;
    completeBoot();
  }, [completeBoot]);

  // Step through systemd service lines and auto-complete on schedule.
  useEffect(() => {
    completedRef.current = false;

    if (timeline.revealAllImmediately) {
      setVisibleLines(timeline.lineCount);
    } else {
      setVisibleLines(1);
    }

    let stepTimer: number | undefined;
    if (!timeline.revealAllImmediately && timeline.stepIntervalMs > 0) {
      stepTimer = window.setInterval(() => {
        setVisibleLines((current) => {
          if (current >= timeline.lineCount) {
            if (stepTimer !== undefined) {
              window.clearInterval(stepTimer);
            }
            return timeline.lineCount;
          }
          return current + 1;
        });
      }, timeline.stepIntervalMs);
    }

    const doneTimer = window.setTimeout(() => {
      finishBoot();
    }, timeline.totalDurationMs);

    return () => {
      if (stepTimer !== undefined) {
        window.clearInterval(stepTimer);
      }
      window.clearTimeout(doneTimer);
    };
  }, [timeline, finishBoot]);

  // Allow instant skip via Escape, Space, or Enter.
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (
        event.key === 'Escape' ||
        event.key === ' ' ||
        event.key === 'Enter'
      ) {
        event.preventDefault();
        finishBoot();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [finishBoot]);

  const progressPercent = Math.round(
    (Math.min(visibleLines, timeline.lineCount) / timeline.lineCount) * 100
  );

  return (
    <div
      onClick={finishBoot}
      className="relative flex h-full w-full cursor-pointer flex-col items-center justify-between overflow-hidden bg-[#0d0e11] px-6 py-10 text-white select-none"
    >
      {/* Subtle radial Plymouth ambient glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-45"
        style={{
          background:
            'radial-gradient(circle at 50% 38%, var(--adw-accent-soft) 0%, transparent 56%)',
        }}
      />

      {/* Top spacer for vertical balance */}
      <div className="relative z-10 h-4" />

      {/* Center Logo, Spinner & Systemd Service Log */}
      <div className="relative z-10 flex w-full max-w-xl flex-col items-center">
        <motion.div
          initial={animationsEnabled ? { opacity: 0, scale: 0.92 } : false}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.35, ease: GNOME_EASE }}
          className="flex flex-col items-center gap-4"
        >
          <div className="flex h-20 w-20 items-center justify-center rounded-3xl border border-white/10 bg-white/[0.04] p-2.5 shadow-[0_18px_50px_rgba(0,0,0,0.65)]">
            <img
              src={logoSrc}
              alt={`${siteConfig.profile_name} boot logo`}
              onError={() => setLogoFailed(true)}
              className="h-full w-full object-contain"
              draggable={false}
            />
          </div>

          <div className="flex items-center gap-2.5">
            <span
              aria-hidden="true"
              className={`h-4 w-4 rounded-full border-2 border-white/20 border-t-white/90 ${
                animationsEnabled ? 'animate-spin' : ''
              }`}
            />
            <span className="text-xs font-medium tracking-wide text-white/75">
              Starting GNOME Desktop Session…
            </span>
          </div>
        </motion.div>

        {/* Systemd Startup Log */}
        <div
          aria-live="polite"
          className="mt-7 w-full rounded-2xl border border-white/10 bg-black/55 p-4 font-mono text-[11px] leading-relaxed shadow-2xl backdrop-blur-md sm:text-xs"
        >
          <div className="min-h-[144px] space-y-1">
            {BOOT_LOG_LINES.slice(0, visibleLines).map((line) => (
              <div key={line} className="flex items-start gap-2.5">
                <span className="shrink-0 font-semibold text-white/55">
                  [
                  <span className="px-1 text-[#57e389]">OK</span>
                  ]
                </span>
                <span className="text-white/85">{line}</span>
              </div>
            ))}
          </div>

          {/* Progress Bar */}
          <div className="mt-3.5 h-1 w-full overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full transition-[width] duration-200 ease-out"
              style={{
                width: `${progressPercent}%`,
                backgroundColor: 'var(--adw-accent)',
              }}
            />
          </div>
        </div>
      </div>

      {/* Bottom Branding & Skip Hint */}
      <div className="relative z-10 flex flex-col items-center gap-1 text-center">
        <span className="text-xs font-semibold tracking-wider text-white/70 uppercase">
          {siteConfig.profile_name} · GNOME 47
        </span>
        <span className="text-[11px] text-white/45">
          Click anywhere or press Space / Esc to skip
        </span>
      </div>
    </div>
  );
}
