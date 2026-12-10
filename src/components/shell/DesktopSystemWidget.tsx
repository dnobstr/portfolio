import { AnimatePresence, motion } from 'framer-motion';
import { EyeOff, Palette, Wifi, WifiOff } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { usePortfolioData } from '../../context/PortfolioDataContext';
import { useSession } from '../../context/SessionContext';
import { useTheme, WIDGET_THEMES } from '../../context/ThemeContext';
import { useWindowManager } from '../../context/WindowManagerContext';
import { useClock } from '../../hooks/useClock';
import { useDesktopTelemetry } from '../../hooks/useDesktopTelemetry';
import { APP_LIST, GNOME_EASE } from '../../lib/adwaita';
import { formatLockClock, formatLockDate } from '../../lib/format';
import {
  buildTerminalMeter,
  computeRatioPercent,
  formatUptime,
} from '../../lib/widgetTelemetry';
import { TOP_BAR_HEIGHT } from '../../lib/windowLayout';
import type { WidgetThemeId } from '../../types/session';

interface DesktopSystemWidgetProps {
  isMobile: boolean;
}

interface TelemetryMetric {
  id: 'apps' | 'visible' | 'featured';
  label: string;
  terminalKey: string;
  valueLabel: string;
  percent: number;
}

const KDE_BAR_GRADIENTS: Record<TelemetryMetric['id'], string> = {
  apps: 'linear-gradient(90deg, #38bdf8, #3b82f6)',
  visible: 'linear-gradient(90deg, #34d399, #14b8a6)',
  featured: 'linear-gradient(90deg, #a78bfa, #e879f9)',
};

const NORDIC_BAR_COLORS: Record<TelemetryMetric['id'], string> = {
  apps: '#88c0d0',
  visible: '#a3be8c',
  featured: '#b48ead',
};

function getContainerClass(theme: WidgetThemeId): string {
  switch (theme) {
    case 'adwaita':
      return 'adw-surface rounded-2xl p-4 shadow-[0_14px_34px_rgba(0,0,0,0.28)] backdrop-blur-md';
    case 'kde-glass':
      return 'rounded-2xl border border-white/15 bg-[#10141f]/68 p-4 text-white shadow-[0_18px_44px_rgba(0,0,0,0.5)] backdrop-blur-2xl';
    case 'terminal':
      return 'rounded-xl border border-emerald-400/30 bg-[#0a100d]/90 p-3.5 font-mono text-emerald-200 shadow-[0_16px_40px_rgba(0,0,0,0.55)] backdrop-blur-md';
    case 'conky':
      return 'rounded-xl border border-transparent bg-transparent p-3 text-white [text-shadow:0_1px_10px_rgba(0,0,0,0.9)]';
    case 'nordic':
      return 'rounded-2xl border border-[#88c0d0]/25 bg-[#2e3440]/84 p-4 text-[#eceff4] shadow-[0_16px_40px_rgba(15,20,30,0.48)] backdrop-blur-xl';
  }
}

export function DesktopSystemWidget({ isMobile }: DesktopSystemWidgetProps) {
  const {
    mode,
    accent,
    animationsEnabled,
    widgetTheme,
    showSystemWidget,
    cycleWidgetTheme,
    setShowSystemWidget,
  } = useTheme();
  const { sessionState } = useSession();
  const { siteConfig, projects, isUsingDefaults } = usePortfolioData();
  const { isAdmin } = useAuth();
  const { openWindows } = useWindowManager();
  const now = useClock(15_000);
  const telemetry = useDesktopTelemetry();

  const isVisible =
    showSystemWidget && !isMobile && sessionState === 'desktop';

  const totalAvailableApps = APP_LIST.filter(
    (app) => !app.adminOnly || isAdmin
  ).length;
  const visibleWindowsCount = openWindows.filter(
    (win) => !win.isMinimized
  ).length;
  const featuredProjectsCount = projects.filter(
    (project) => project.is_featured
  ).length;

  const metrics: TelemetryMetric[] = [
    {
      id: 'apps',
      label: 'Open Apps',
      terminalKey: 'APPS',
      valueLabel: `${openWindows.length} / ${totalAvailableApps}`,
      percent: computeRatioPercent(openWindows.length, totalAvailableApps),
    },
    {
      id: 'visible',
      label: 'Visible Windows',
      terminalKey: 'VIEW',
      valueLabel:
        openWindows.length > 0
          ? `${visibleWindowsCount} / ${openWindows.length}`
          : '0 / 0',
      percent: computeRatioPercent(visibleWindowsCount, openWindows.length),
    },
    {
      id: 'featured',
      label: 'Featured Work',
      terminalKey: 'WORK',
      valueLabel: `${featuredProjectsCount} / ${projects.length}`,
      percent: computeRatioPercent(featuredProjectsCount, projects.length),
    },
  ];

  const activeThemeMeta =
    WIDGET_THEMES.find((item) => item.id === widgetTheme) ?? WIDGET_THEMES[0];

  const displayReadout = `${telemetry.viewportWidth}×${telemetry.viewportHeight}${
    telemetry.devicePixelRatio > 1
      ? ` @${telemetry.devicePixelRatio.toFixed(1)}x`
      : ''
  }`;

  const syncLabel = !telemetry.online
    ? 'Offline'
    : isUsingDefaults
      ? 'Local Defaults'
      : 'Supabase Live';

  const syncWithNetwork =
    telemetry.online && telemetry.connectionType
      ? `${syncLabel} · ${telemetry.connectionType.toUpperCase()}`
      : syncLabel;

  const isAdwaita = widgetTheme === 'adwaita';
  const isTerminal = widgetTheme === 'terminal';
  const isConky = widgetTheme === 'conky';
  const isNordic = widgetTheme === 'nordic';

  const subtleTextStyle = isAdwaita
    ? { color: 'var(--adw-fg-muted)' }
    : isNordic
      ? { color: '#d8dee9' }
      : isTerminal
        ? { color: 'rgba(110, 231, 183, 0.7)' }
        : { color: 'rgba(255, 255, 255, 0.68)' };

  const secondaryTextStyle = isAdwaita
    ? { color: 'var(--adw-fg-secondary)' }
    : isNordic
      ? { color: '#e5e9f0' }
      : isTerminal
        ? { color: '#a7f3d0' }
        : { color: 'rgba(255, 255, 255, 0.86)' };

  const dividerColor = isAdwaita
    ? 'var(--adw-border)'
    : isNordic
      ? 'rgba(136, 192, 208, 0.18)'
      : isTerminal
        ? 'rgba(52, 211, 153, 0.22)'
        : 'rgba(255, 255, 255, 0.14)';

  const renderMetricRow = (metric: TelemetryMetric) => {
    if (isTerminal) {
      return (
        <div
          key={metric.id}
          className="flex items-center justify-between gap-2 text-[11px] tabular-nums"
        >
          <span className="w-10 shrink-0 text-emerald-400/80">
            {metric.terminalKey}
          </span>
          <span className="tracking-tight text-emerald-300">
            [{buildTerminalMeter(metric.percent, 10)}]
          </span>
          <span className="min-w-[44px] text-right text-emerald-100/90">
            {metric.valueLabel}
          </span>
        </div>
      );
    }

    const barFillStyle =
      widgetTheme === 'kde-glass'
        ? {
            width: `${metric.percent}%`,
            background: KDE_BAR_GRADIENTS[metric.id],
          }
        : widgetTheme === 'nordic'
          ? {
              width: `${metric.percent}%`,
              backgroundColor: NORDIC_BAR_COLORS[metric.id],
            }
          : {
              width: `${metric.percent}%`,
              backgroundColor: 'var(--adw-accent)',
            };

    const trackBg = isAdwaita
      ? 'var(--adw-pill-bg)'
      : isNordic
        ? 'rgba(216, 222, 233, 0.14)'
        : 'rgba(255, 255, 255, 0.14)';

    return (
      <div key={metric.id} className="space-y-1">
        <div className="flex items-center justify-between text-[11px]">
          <span
            className={isConky ? 'font-medium tracking-wider uppercase' : 'font-medium'}
            style={secondaryTextStyle}
          >
            {metric.label}
          </span>
          <span className="font-mono tabular-nums" style={subtleTextStyle}>
            {metric.valueLabel}
          </span>
        </div>
        <div
          className={`w-full overflow-hidden rounded-full ${
            isConky ? 'h-[2px]' : 'h-1.5'
          }`}
          style={{ backgroundColor: trackBg }}
        >
          <div
            className="h-full rounded-full transition-[width] duration-300 ease-out"
            style={barFillStyle}
          />
        </div>
      </div>
    );
  };

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.aside
          key="desktop-system-widget"
          aria-label="Desktop System Telemetry Widget"
          data-widget-theme={widgetTheme}
          initial={animationsEnabled ? { opacity: 0, y: -8, scale: 0.98 } : false}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={animationsEnabled ? { opacity: 0, y: -6, scale: 0.98 } : { opacity: 0 }}
          transition={{ duration: 0.2, ease: GNOME_EASE }}
          style={{ top: TOP_BAR_HEIGHT + 16 }}
          className={`group fixed right-4 z-[5] w-[284px] select-none ${getContainerClass(
            widgetTheme
          )}`}
        >
          {/* Hover / Focus Action Controls */}
          <div className="absolute top-2.5 right-2.5 flex items-center gap-1 opacity-0 transition-opacity duration-150 group-focus-within:opacity-100 group-hover:opacity-100">
            <button
              type="button"
              onClick={cycleWidgetTheme}
              title={`Theme: ${activeThemeMeta.label} (click to cycle)`}
              aria-label={`Cycle widget theme (current: ${activeThemeMeta.label})`}
              className="flex h-6 w-6 items-center justify-center rounded-lg transition-colors"
              style={{
                backgroundColor: isAdwaita
                  ? 'var(--adw-pill-bg)'
                  : 'rgba(255, 255, 255, 0.12)',
                color: isAdwaita ? 'var(--adw-fg)' : '#ffffff',
              }}
            >
              <Palette className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setShowSystemWidget(false)}
              title="Hide desktop widget"
              aria-label="Hide desktop widget"
              className="flex h-6 w-6 items-center justify-center rounded-lg transition-colors"
              style={{
                backgroundColor: isAdwaita
                  ? 'var(--adw-pill-bg)'
                  : 'rgba(255, 255, 255, 0.12)',
                color: isAdwaita ? 'var(--adw-fg)' : '#ffffff',
              }}
            >
              <EyeOff className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Header: Clock, Date & Live Uptime */}
          {isTerminal ? (
            <div className="space-y-1 pr-14">
              <div className="text-[11px] font-semibold text-emerald-400">
                $ sys-hud --live
              </div>
              <div className="flex items-baseline justify-between gap-2 tabular-nums">
                <span className="text-2xl font-semibold text-emerald-100">
                  {formatLockClock(now)}
                </span>
                <span className="text-[11px] text-emerald-300/80">
                  UP {formatUptime(telemetry.uptimeSeconds)}
                </span>
              </div>
              <div className="text-[10px] text-emerald-400/65">
                {formatLockDate(now)}
              </div>
            </div>
          ) : (
            <div className="flex items-end justify-between gap-2 pr-12">
              <div>
                <div
                  className={`text-3xl leading-none font-light tracking-tight tabular-nums ${
                    isAdwaita ? '' : 'text-white'
                  }`}
                  style={isAdwaita ? { color: 'var(--adw-fg)' } : undefined}
                >
                  {formatLockClock(now)}
                </div>
                <div className="mt-1 text-[11px] font-medium" style={subtleTextStyle}>
                  {formatLockDate(now)}
                </div>
              </div>
              <div className="text-right">
                <div
                  className="text-[10px] font-medium tracking-wider uppercase"
                  style={subtleTextStyle}
                >
                  Uptime
                </div>
                <div
                  className="font-mono text-xs font-semibold tabular-nums"
                  style={secondaryTextStyle}
                >
                  {formatUptime(telemetry.uptimeSeconds)}
                </div>
              </div>
            </div>
          )}

          {/* Live Ratio Meters */}
          <div
            className="mt-3.5 space-y-2.5 border-t pt-3"
            style={{ borderColor: dividerColor }}
          >
            {metrics.map(renderMetricRow)}
          </div>

          {/* Real Browser & Portfolio Telemetry Readouts */}
          <dl
            className="mt-3.5 space-y-1.5 border-t pt-3 text-[11px]"
            style={{ borderColor: dividerColor }}
          >
            <div className="flex items-center justify-between gap-2">
              <dt style={subtleTextStyle}>
                {isTerminal ? 'DISP' : 'Display'}
              </dt>
              <dd className="font-mono tabular-nums" style={secondaryTextStyle}>
                {displayReadout}
              </dd>
            </div>

            <div className="flex items-center justify-between gap-2">
              <dt className="flex items-center gap-1" style={subtleTextStyle}>
                {telemetry.online ? (
                  <Wifi className="h-3 w-3 shrink-0" />
                ) : (
                  <WifiOff className="h-3 w-3 shrink-0 text-red-400" />
                )}
                <span>{isTerminal ? 'SYNC' : 'Status'}</span>
              </dt>
              <dd className="truncate font-mono" style={secondaryTextStyle}>
                {syncWithNetwork}
              </dd>
            </div>

            <div className="flex items-center justify-between gap-2">
              <dt style={subtleTextStyle}>
                {isTerminal ? 'HOST' : 'Environment'}
              </dt>
              <dd className="truncate font-mono" style={secondaryTextStyle}>
                {telemetry.cpuCores ? `${telemetry.cpuCores}T · ` : ''}
                {siteConfig.tech_stack.length} skills
              </dd>
            </div>

            <div className="flex items-center justify-between gap-2">
              <dt style={subtleTextStyle}>
                {isTerminal ? 'SKIN' : 'Appearance'}
              </dt>
              <dd className="font-mono capitalize" style={secondaryTextStyle}>
                {mode} · {accent}
              </dd>
            </div>
          </dl>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
