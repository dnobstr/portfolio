import { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { usePortfolioData } from '../../context/PortfolioDataContext';
import { useSession } from '../../context/SessionContext';
import { useWindowManager } from '../../context/WindowManagerContext';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { DEFAULT_WALLPAPER_URL } from '../../lib/defaults';
import { sanitizeExternalUrl } from '../../lib/format';
import { WindowLayer } from '../window/WindowLayer';
import { ActivitiesOverview } from './ActivitiesOverview';
import { DesktopSystemWidget } from './DesktopSystemWidget';
import { Dock } from './Dock';
import { SessionOverlay } from './SessionOverlay';
import { TopBar, type TopBarPopover } from './TopBar';

const WELCOME_SESSION_KEY = 'gnome-portfolio:welcome-opened';

export function DesktopShell() {
  const { siteConfig } = usePortfolioData();
  const { isAdmin, authLoading } = useAuth();
  const { sessionState, activitiesOpen, setActivitiesOpen } = useSession();
  const { windows, openApp, closeApp, openWindows } = useWindowManager();
  const isMobile = useMediaQuery('(max-width: 767px)');

  const [activePopover, setActivePopover] = useState<TopBarPopover>(null);
  const welcomeCheckedRef = useRef(false);

  const wallpaperUrl =
    sanitizeExternalUrl(siteConfig.wallpaper_url) ?? DEFAULT_WALLPAPER_URL;

  // Auto-open Text Editor (readme.txt) once per browser session on first desktop arrival.
  useEffect(() => {
    if (sessionState !== 'desktop' || welcomeCheckedRef.current) return;
    welcomeCheckedRef.current = true;

    let alreadyOpened = false;
    try {
      alreadyOpened =
        window.sessionStorage.getItem(WELCOME_SESSION_KEY) === 'true';
    } catch {
      alreadyOpened = false;
    }

    if (alreadyOpened || openWindows.length > 0) return;

    try {
      window.sessionStorage.setItem(WELCOME_SESSION_KEY, 'true');
    } catch {
      // Ignore sessionStorage write restrictions
    }
    openApp('text-editor');
  }, [sessionState, openWindows.length, openApp]);

  // Close privileged Admin Panel window immediately whenever admin signs out.
  useEffect(() => {
    if (!authLoading && !isAdmin && windows.admin.isOpen) {
      closeApp('admin');
    }
  }, [authLoading, isAdmin, windows.admin.isOpen, closeApp]);

  // Close popovers and Activities cleanly whenever leaving the desktop session.
  useEffect(() => {
    if (sessionState !== 'desktop') {
      setActivePopover(null);
    }
  }, [sessionState]);

  // Global Escape handler: dismiss TopBar popovers first, then Activities Overview.
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (activePopover !== null) {
        setActivePopover(null);
        return;
      }
      if (activitiesOpen) {
        setActivitiesOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activePopover, activitiesOpen, setActivitiesOpen]);

  const handleClosePopovers = useCallback(() => {
    setActivePopover(null);
  }, []);

  const handleTogglePopover = useCallback(
    (target: Exclude<TopBarPopover, null>) => {
      setActivitiesOpen(false);
      setActivePopover((current) => (current === target ? null : target));
    },
    [setActivitiesOpen]
  );

  return (
    <div
      className="fixed inset-0 overflow-hidden bg-cover bg-center"
      style={{ backgroundImage: `url(${wallpaperUrl})` }}
    >
      <TopBar
        activePopover={activePopover}
        onTogglePopover={handleTogglePopover}
        onClosePopovers={handleClosePopovers}
        isMobile={isMobile}
      />

      <main aria-label="GNOME Desktop Workspace" className="h-full w-full">
        <DesktopSystemWidget isMobile={isMobile} />
        <WindowLayer isMobile={isMobile} />
      </main>

      <ActivitiesOverview onClosePopovers={handleClosePopovers} />

      <Dock isMobile={isMobile} onClosePopovers={handleClosePopovers} />

      <SessionOverlay />
    </div>
  );
}
