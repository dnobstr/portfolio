import { motion } from 'framer-motion';
import {
  Check,
  LayoutGrid,
  Lock,
  LogIn,
  LogOut,
  MonitorOff,
  Moon,
  Power,
  Settings,
  Sparkles,
  Sun,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useSession } from '../../context/SessionContext';
import { useTheme, WIDGET_THEMES } from '../../context/ThemeContext';
import { useWindowManager } from '../../context/WindowManagerContext';
import { ADWAITA_ACCENTS, GNOME_EASE } from '../../lib/adwaita';

interface QuickSettingsPopoverProps {
  onClose: () => void;
}

export function QuickSettingsPopover({ onClose }: QuickSettingsPopoverProps) {
  const {
    mode,
    accent,
    animationsEnabled,
    widgetTheme,
    showSystemWidget,
    toggleMode,
    setAccent,
    toggleAnimations,
    setWidgetTheme,
    setShowSystemWidget,
    toggleSystemWidget,
  } = useTheme();
  const { isAdmin, signOut } = useAuth();
  const { lock, sleep, shutdown, setActivitiesOpen } = useSession();
  const { openApp } = useWindowManager();

  const handleOpenSettings = () => {
    setActivitiesOpen(false);
    openApp('settings');
    onClose();
  };

  const handleAdminAction = () => {
    onClose();
    if (isAdmin) {
      void signOut();
    } else {
      lock('admin');
    }
  };

  const handleLock = () => {
    onClose();
    lock('guest');
  };

  const handleSleep = () => {
    onClose();
    sleep();
  };

  const handleShutdown = () => {
    onClose();
    shutdown();
  };

  return (
    <motion.div
      role="dialog"
      aria-label="Quick Settings"
      initial={{ opacity: 0, y: -8, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -6, scale: 0.98 }}
      transition={{ duration: 0.16, ease: GNOME_EASE }}
      className="shell-popover fixed top-10 right-2 z-[2400] w-[328px] max-w-[calc(100vw-16px)] space-y-3.5 rounded-2xl p-4 shadow-2xl"
    >
      {/* Top Action Bar */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={handleOpenSettings}
          className="flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-xs font-medium text-white/90 transition-colors hover:bg-white/18"
        >
          <Settings className="h-3.5 w-3.5" />
          <span>Settings</span>
        </button>

        <button
          type="button"
          onClick={handleAdminAction}
          className="flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-xs font-medium text-white/90 transition-colors hover:bg-white/18"
        >
          {isAdmin ? (
            <>
              <LogOut className="h-3.5 w-3.5" />
              <span>Sign Out</span>
            </>
          ) : (
            <>
              <LogIn className="h-3.5 w-3.5" />
              <span>Admin Login</span>
            </>
          )}
        </button>
      </div>

      {/* Quick Toggle Pills */}
      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          aria-pressed={mode === 'dark'}
          onClick={toggleMode}
          className="flex items-center gap-2.5 rounded-full px-3.5 py-2.5 text-left text-xs font-medium transition-colors"
          style={
            mode === 'dark'
              ? {
                  backgroundColor: 'var(--adw-accent)',
                  color: 'var(--adw-accent-fg)',
                }
              : {
                  backgroundColor: 'rgba(255, 255, 255, 0.1)',
                  color: '#ffffff',
                }
          }
        >
          {mode === 'dark' ? (
            <Moon className="h-4 w-4 shrink-0" />
          ) : (
            <Sun className="h-4 w-4 shrink-0" />
          )}
          <div className="min-w-0">
            <div className="truncate font-semibold">
              {mode === 'dark' ? 'Dark Style' : 'Light Style'}
            </div>
            <div className="truncate text-[10px] opacity-80">
              {mode === 'dark' ? 'On' : 'Off'}
            </div>
          </div>
        </button>

        <button
          type="button"
          aria-pressed={animationsEnabled}
          onClick={toggleAnimations}
          className="flex items-center gap-2.5 rounded-full px-3.5 py-2.5 text-left text-xs font-medium transition-colors"
          style={
            animationsEnabled
              ? {
                  backgroundColor: 'var(--adw-accent)',
                  color: 'var(--adw-accent-fg)',
                }
              : {
                  backgroundColor: 'rgba(255, 255, 255, 0.1)',
                  color: '#ffffff',
                }
          }
        >
          <Sparkles className="h-4 w-4 shrink-0" />
          <div className="min-w-0">
            <div className="truncate font-semibold">Animations</div>
            <div className="truncate text-[10px] opacity-80">
              {animationsEnabled ? 'Enabled' : 'Reduced'}
            </div>
          </div>
        </button>
      </div>

      {/* Compact GNOME Accent Swatches */}
      <div className="rounded-xl bg-white/6 p-3">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-[11px] font-medium text-white/75">
            Accent Color
          </span>
          <span className="text-[11px] font-medium text-white/55 capitalize">
            {accent}
          </span>
        </div>
        <div className="flex items-center justify-between gap-1.5">
          {ADWAITA_ACCENTS.map((swatch) => {
            const active = accent === swatch.id;
            return (
              <button
                key={swatch.id}
                type="button"
                aria-label={`Set ${swatch.label} accent color`}
                aria-pressed={active}
                title={swatch.label}
                onClick={() => setAccent(swatch.id)}
                className="flex h-7 w-7 items-center justify-center rounded-full transition-transform hover:scale-110"
                style={{
                  backgroundColor: swatch.hex,
                  outline: active ? '2px solid #ffffff' : 'none',
                  outlineOffset: '2px',
                }}
              >
                {active && (
                  <Check className="h-3.5 w-3.5 text-white" strokeWidth={3} />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Desktop System Widget Toggle & 5-Theme Selector */}
      <div className="space-y-2.5 rounded-xl bg-white/6 p-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-white/80">
            <LayoutGrid className="h-3.5 w-3.5 text-white/65" />
            <span>Desktop Widget</span>
          </div>
          <button
            type="button"
            aria-pressed={showSystemWidget}
            onClick={toggleSystemWidget}
            className="rounded-full px-2.5 py-0.5 text-[11px] font-semibold transition-colors"
            style={
              showSystemWidget
                ? {
                    backgroundColor: 'var(--adw-accent)',
                    color: 'var(--adw-accent-fg)',
                  }
                : {
                    backgroundColor: 'rgba(255, 255, 255, 0.12)',
                    color: 'rgba(255, 255, 255, 0.8)',
                  }
            }
          >
            {showSystemWidget ? 'Visible' : 'Hidden'}
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {WIDGET_THEMES.map((themeItem) => {
            const active = widgetTheme === themeItem.id;
            return (
              <button
                key={themeItem.id}
                type="button"
                aria-pressed={active}
                title={themeItem.description}
                onClick={() => {
                  setWidgetTheme(themeItem.id);
                  if (!showSystemWidget) {
                    setShowSystemWidget(true);
                  }
                }}
                className="rounded-full px-2.5 py-1 text-[10px] font-medium transition-colors"
                style={
                  active && showSystemWidget
                    ? {
                        backgroundColor: 'var(--adw-accent)',
                        color: 'var(--adw-accent-fg)',
                      }
                    : {
                        backgroundColor: 'rgba(255, 255, 255, 0.1)',
                        color: 'rgba(255, 255, 255, 0.82)',
                      }
                }
              >
                {themeItem.label.replace('Libadwaita Native', 'Adwaita')}
              </button>
            );
          })}
        </div>
      </div>

      {/* Power & Session Row */}
      <div className="grid grid-cols-3 gap-2 border-t border-white/10 pt-3">
        <button
          type="button"
          onClick={handleLock}
          className="flex items-center justify-center gap-1.5 rounded-xl bg-white/8 px-2.5 py-2 text-xs font-medium text-white/90 transition-colors hover:bg-white/16"
        >
          <Lock className="h-3.5 w-3.5" />
          <span>Lock</span>
        </button>
        <button
          type="button"
          onClick={handleSleep}
          className="flex items-center justify-center gap-1.5 rounded-xl bg-white/8 px-2.5 py-2 text-xs font-medium text-white/90 transition-colors hover:bg-white/16"
        >
          <MonitorOff className="h-3.5 w-3.5" />
          <span>Sleep</span>
        </button>
        <button
          type="button"
          onClick={handleShutdown}
          className="flex items-center justify-center gap-1.5 rounded-xl bg-white/8 px-2.5 py-2 text-xs font-medium text-white/90 transition-colors hover:bg-red-500/30 hover:text-red-100"
        >
          <Power className="h-3.5 w-3.5" />
          <span>Power</span>
        </button>
      </div>
    </motion.div>
  );
}
