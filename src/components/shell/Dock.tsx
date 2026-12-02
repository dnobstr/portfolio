import { motion } from 'framer-motion';
import { useAuth } from '../../context/AuthContext';
import { useSession } from '../../context/SessionContext';
import { useWindowManager } from '../../context/WindowManagerContext';
import { APP_LIST, GNOME_SPRING } from '../../lib/adwaita';
import type { AppId } from '../../types/window';
import { AppIcon } from './AppIcon';

interface DockProps {
  isMobile: boolean;
  onClosePopovers: () => void;
}

export function Dock({ isMobile, onClosePopovers }: DockProps) {
  const {
    windows,
    focusedAppId,
    openApp,
    focusApp,
    minimizeApp,
    restoreAndFocus,
  } = useWindowManager();
  const { isAdmin } = useAuth();
  const { setActivitiesOpen } = useSession();

  const pinnedApps = APP_LIST.filter((app) => app.pinnedInDock);
  const adminApp = APP_LIST.find((app) => app.id === 'admin');
  const showAdminInDock = Boolean(adminApp && isAdmin);

  const handleDockClick = (appId: AppId) => {
    onClosePopovers();
    setActivitiesOpen(false);

    const win = windows[appId];
    if (!win.isOpen) {
      openApp(appId);
      return;
    }

    if (win.isMinimized) {
      restoreAndFocus(appId);
      return;
    }

    if (focusedAppId === appId && !isMobile) {
      minimizeApp(appId);
      return;
    }

    focusApp(appId);
  };

  const renderDockButton = (appId: AppId, label: string) => {
    const win = windows[appId];
    const isFocused = win.isOpen && !win.isMinimized && focusedAppId === appId;

    return (
      <div key={appId} className="group relative flex flex-col items-center">
        {/* Hover Tooltip (Desktop) */}
        <span
          role="tooltip"
          className="pointer-events-none absolute -top-9 hidden rounded-lg bg-black/85 px-2.5 py-1 text-[11px] font-medium whitespace-nowrap text-white opacity-0 shadow-lg backdrop-blur-md transition-all duration-150 group-hover:-translate-y-0.5 group-hover:opacity-100 sm:block"
        >
          {label}
        </span>

        <motion.button
          type="button"
          data-dock-app={appId}
          onClick={() => handleDockClick(appId)}
          aria-label={label}
          aria-pressed={isFocused}
          whileHover={{ y: -3, scale: 1.06 }}
          whileTap={{ scale: 0.94 }}
          transition={GNOME_SPRING}
          className={`flex items-center justify-center rounded-2xl p-1 transition-colors ${
            isFocused
              ? 'bg-white/16'
              : win.isOpen
                ? 'bg-white/8 hover:bg-white/14'
                : 'hover:bg-white/12'
          }`}
        >
          <AppIcon appId={appId} size={isMobile ? 'sm' : 'md'} />
        </motion.button>

        {/* Running / Focused Indicator Dot */}
        <span
          aria-hidden="true"
          className={`mt-1 h-1 rounded-full transition-all duration-200 ${
            isFocused
              ? 'w-4 opacity-100'
              : win.isOpen
                ? 'w-1.5 bg-white/70 opacity-100'
                : 'w-1 opacity-0'
          }`}
          style={
            isFocused ? { backgroundColor: 'var(--adw-accent)' } : undefined
          }
        />
      </div>
    );
  };

  return (
    <nav
      aria-label="Application Dock"
      className="pointer-events-none fixed inset-x-0 bottom-3 z-[2200] flex justify-center px-3"
    >
      <div className="shell-dock pointer-events-auto flex items-center gap-1.5 rounded-[22px] px-2.5 pt-2 pb-1.5 shadow-[0_14px_38px_rgba(0,0,0,0.48)] sm:gap-2 sm:px-3">
        {pinnedApps.map((app) => renderDockButton(app.id, app.shortName))}

        {showAdminInDock && adminApp && (
          <>
            <div
              aria-hidden="true"
              className="mx-0.5 h-8 w-px self-center bg-white/15"
            />
            {renderDockButton(adminApp.id, adminApp.shortName)}
          </>
        )}
      </div>
    </nav>
  );
}
