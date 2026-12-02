import { AnimatePresence } from 'framer-motion';
import { ChevronDown, Moon, Power, ShieldCheck, Sun } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useSession } from '../../context/SessionContext';
import { useTheme } from '../../context/ThemeContext';
import { useWindowManager } from '../../context/WindowManagerContext';
import { useClock } from '../../hooks/useClock';
import { APP_REGISTRY } from '../../lib/adwaita';
import { formatTopBarDate } from '../../lib/format';
import { TOP_BAR_HEIGHT } from '../../lib/windowLayout';
import { AppIcon } from './AppIcon';
import { CalendarPopover } from './CalendarPopover';
import { QuickSettingsPopover } from './QuickSettingsPopover';

export type TopBarPopover = 'calendar' | 'quick-settings' | null;

interface TopBarProps {
  activePopover: TopBarPopover;
  onTogglePopover: (target: Exclude<TopBarPopover, null>) => void;
  onClosePopovers: () => void;
  isMobile: boolean;
}

export function TopBar({
  activePopover,
  onTogglePopover,
  onClosePopovers,
  isMobile,
}: TopBarProps) {
  const now = useClock(15_000);
  const { activitiesOpen, toggleActivities } = useSession();
  const { mode } = useTheme();
  const { isAdmin } = useAuth();
  const { focusedAppId } = useWindowManager();

  const focusedApp = focusedAppId ? APP_REGISTRY[focusedAppId] : null;

  const handleToggleActivities = () => {
    onClosePopovers();
    toggleActivities();
  };

  return (
    <>
      <header
        role="banner"
        className="fixed inset-x-0 top-0 z-[2300] flex select-none items-center justify-between px-2 text-xs font-medium"
        style={{
          height: TOP_BAR_HEIGHT,
          backgroundColor: 'var(--shell-panel-bg)',
          color: 'var(--shell-panel-fg)',
        }}
      >
        {/* Left: Activities + Active Window */}
        <div className="flex min-w-0 items-center gap-1.5">
          <button
            type="button"
            onClick={handleToggleActivities}
            aria-expanded={activitiesOpen}
            aria-label="Toggle Activities Overview"
            className="flex h-6 items-center gap-1.5 rounded-full px-2.5 text-xs font-medium transition-colors"
            style={{
              backgroundColor: activitiesOpen
                ? 'var(--shell-panel-active)'
                : 'transparent',
            }}
            onMouseEnter={(e) => {
              if (!activitiesOpen) {
                e.currentTarget.style.backgroundColor =
                  'var(--shell-panel-hover)';
              }
            }}
            onMouseLeave={(e) => {
              if (!activitiesOpen) {
                e.currentTarget.style.backgroundColor = 'transparent';
              }
            }}
          >
            <span
              className={`h-1.5 rounded-full transition-all ${
                activitiesOpen ? 'w-4 bg-white' : 'w-2 bg-white/80'
              }`}
              aria-hidden="true"
            />
            <span>Activities</span>
          </button>

          {!isMobile && !activitiesOpen && focusedApp && (
            <div className="flex min-w-0 items-center gap-1.5 rounded-full px-2 py-0.5 text-white/85">
              <AppIcon appId={focusedApp.id} variant="glyph" size="xs" />
              <span className="max-w-[160px] truncate text-xs font-medium">
                {focusedApp.shortName}
              </span>
            </div>
          )}
        </div>

        {/* Center: Live Clock & Calendar Trigger */}
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <button
            type="button"
            onClick={() => onTogglePopover('calendar')}
            aria-expanded={activePopover === 'calendar'}
            aria-haspopup="dialog"
            className="pointer-events-auto flex h-6 items-center rounded-full px-3 text-xs font-semibold tracking-tight tabular-nums transition-colors"
            style={{
              backgroundColor:
                activePopover === 'calendar'
                  ? 'var(--shell-panel-active)'
                  : 'transparent',
            }}
            onMouseEnter={(e) => {
              if (activePopover !== 'calendar') {
                e.currentTarget.style.backgroundColor =
                  'var(--shell-panel-hover)';
              }
            }}
            onMouseLeave={(e) => {
              if (activePopover !== 'calendar') {
                e.currentTarget.style.backgroundColor = 'transparent';
              }
            }}
          >
            {formatTopBarDate(now)}
          </button>
        </div>

        {/* Right: Quick Settings / System Pill */}
        <div className="flex items-center">
          <button
            type="button"
            onClick={() => onTogglePopover('quick-settings')}
            aria-expanded={activePopover === 'quick-settings'}
            aria-haspopup="dialog"
            aria-label="Open Quick Settings"
            className="flex h-6 items-center gap-2 rounded-full px-2.5 transition-colors"
            style={{
              backgroundColor:
                activePopover === 'quick-settings'
                  ? 'var(--shell-panel-active)'
                  : 'transparent',
            }}
            onMouseEnter={(e) => {
              if (activePopover !== 'quick-settings') {
                e.currentTarget.style.backgroundColor =
                  'var(--shell-panel-hover)';
              }
            }}
            onMouseLeave={(e) => {
              if (activePopover !== 'quick-settings') {
                e.currentTarget.style.backgroundColor = 'transparent';
              }
            }}
          >
            {isAdmin && (
              <ShieldCheck
                className="h-3.5 w-3.5"
                style={{ color: 'var(--adw-success)' }}
                aria-label="Admin session active"
              />
            )}
            {mode === 'dark' ? (
              <Moon className="h-3.5 w-3.5 text-white/85" />
            ) : (
              <Sun className="h-3.5 w-3.5 text-white/85" />
            )}
            <Power className="h-3.5 w-3.5 text-white/85" />
            <ChevronDown className="h-3 w-3 text-white/65" />
          </button>
        </div>
      </header>

      {/* Click-outside backdrop for active TopBar popover */}
      {activePopover !== null && (
        <div
          aria-hidden="true"
          onClick={onClosePopovers}
          className="fixed inset-0 z-[2350]"
        />
      )}

      {/* Animated Popovers */}
      <AnimatePresence>
        {activePopover === 'calendar' && <CalendarPopover now={now} />}
        {activePopover === 'quick-settings' && (
          <QuickSettingsPopover onClose={onClosePopovers} />
        )}
      </AnimatePresence>
    </>
  );
}
