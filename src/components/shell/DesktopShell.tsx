import { useCallback, useEffect, useState } from 'react';
import { usePortfolioData } from '../../context/PortfolioDataContext';
import { useSession } from '../../context/SessionContext';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { DEFAULT_WALLPAPER_URL } from '../../lib/defaults';
import { sanitizeExternalUrl } from '../../lib/format';
import { WindowLayer } from '../window/WindowLayer';
import { ActivitiesOverview } from './ActivitiesOverview';
import { Dock } from './Dock';
import { SessionOverlay } from './SessionOverlay';
import { TopBar, type TopBarPopover } from './TopBar';

export function DesktopShell() {
  const { siteConfig } = usePortfolioData();
  const { sessionState, activitiesOpen, completeBoot, setActivitiesOpen } =
    useSession();
  const isMobile = useMediaQuery('(max-width: 767px)');

  const [activePopover, setActivePopover] = useState<TopBarPopover>(null);

  const wallpaperUrl =
    sanitizeExternalUrl(siteConfig.wallpaper_url) ?? DEFAULT_WALLPAPER_URL;

  // Phase 2.0.2 skips the full Plymouth boot splash and enters the desktop directly.
  useEffect(() => {
    if (sessionState === 'booting') {
      completeBoot();
    }
  }, [sessionState, completeBoot]);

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
        <WindowLayer isMobile={isMobile} />
      </main>

      <ActivitiesOverview onClosePopovers={handleClosePopovers} />

      <Dock isMobile={isMobile} onClosePopovers={handleClosePopovers} />

      <SessionOverlay />
    </div>
  );
}
