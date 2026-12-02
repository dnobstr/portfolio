import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Search, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useSession } from '../../context/SessionContext';
import { useWindowManager } from '../../context/WindowManagerContext';
import { APP_LIST, GNOME_EASE, GNOME_SPRING } from '../../lib/adwaita';
import { TOP_BAR_HEIGHT } from '../../lib/windowLayout';
import type { AppId } from '../../types/window';
import { AppIcon } from './AppIcon';

interface ActivitiesOverviewProps {
  onClosePopovers: () => void;
}

export function ActivitiesOverview({
  onClosePopovers,
}: ActivitiesOverviewProps) {
  const { activitiesOpen, setActivitiesOpen } = useSession();
  const { isAdmin } = useAuth();
  const {
    openWindows,
    focusedAppId,
    openApp,
    closeApp,
    restoreAndFocus,
  } = useWindowManager();

  const [query, setQuery] = useState('');
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (activitiesOpen) {
      setQuery('');
      const frame = window.requestAnimationFrame(() => {
        searchInputRef.current?.focus();
      });
      return () => window.cancelAnimationFrame(frame);
    }
  }, [activitiesOpen]);

  const availableApps = useMemo(
    () => APP_LIST.filter((app) => !app.adminOnly || isAdmin),
    [isAdmin]
  );

  const normalizedQuery = query.trim().toLowerCase();

  const filteredApps = useMemo(() => {
    if (!normalizedQuery) return availableApps;
    return availableApps.filter(
      (app) =>
        app.name.toLowerCase().includes(normalizedQuery) ||
        app.shortName.toLowerCase().includes(normalizedQuery) ||
        app.description.toLowerCase().includes(normalizedQuery)
    );
  }, [availableApps, normalizedQuery]);

  const filteredOpenWindows = useMemo(() => {
    if (!normalizedQuery) return openWindows;
    return openWindows.filter((win) =>
      win.title.toLowerCase().includes(normalizedQuery)
    );
  }, [openWindows, normalizedQuery]);

  const handleLaunchApp = (appId: AppId) => {
    onClosePopovers();
    openApp(appId);
    setActivitiesOpen(false);
  };

  const handleSelectOpenWindow = (appId: AppId) => {
    onClosePopovers();
    restoreAndFocus(appId);
    setActivitiesOpen(false);
  };

  const handleSearchKeyDown = (
    event: React.KeyboardEvent<HTMLInputElement>
  ) => {
    if (event.key === 'Enter' && filteredApps.length > 0) {
      event.preventDefault();
      handleLaunchApp(filteredApps[0].id);
    }
  };

  return (
    <AnimatePresence>
      {activitiesOpen && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Activities Overview"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18, ease: GNOME_EASE }}
          onClick={() => setActivitiesOpen(false)}
          className="fixed inset-x-0 bottom-0 z-[2100] overflow-y-auto bg-black/55 backdrop-blur-xl"
          style={{ top: TOP_BAR_HEIGHT }}
        >
          <div
            onClick={(event) => event.stopPropagation()}
            className="mx-auto flex w-full max-w-4xl flex-col gap-8 px-5 pt-7 pb-28 sm:px-8"
          >
            {/* Search Pill */}
            <div className="mx-auto w-full max-w-md">
              <div className="relative flex items-center">
                <Search className="pointer-events-none absolute left-3.5 h-4 w-4 text-white/55" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  onKeyDown={handleSearchKeyDown}
                  placeholder="Type to search apps…"
                  aria-label="Search applications"
                  className="w-full rounded-full border border-white/15 bg-white/10 py-2.5 pr-9 pl-10 text-sm text-white placeholder:text-white/50 backdrop-blur-md transition-colors focus:border-white/35 focus:bg-white/14 focus:outline-none"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    aria-label="Clear search"
                    className="absolute right-2.5 flex h-6 w-6 items-center justify-center rounded-full text-white/65 transition-colors hover:bg-white/15 hover:text-white"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Open Windows Overview */}
            {filteredOpenWindows.length > 0 && (
              <section aria-label="Open windows" className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-xs font-semibold tracking-wider text-white/60 uppercase">
                    Open Windows ({filteredOpenWindows.length})
                  </h2>
                </div>
                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                  {filteredOpenWindows.map((win) => {
                    const isFocused =
                      !win.isMinimized && focusedAppId === win.appId;
                    return (
                      <motion.div
                        key={win.appId}
                        layout
                        transition={GNOME_SPRING}
                        className="group relative overflow-hidden rounded-2xl border border-white/14 bg-white/8 text-left backdrop-blur-md transition-colors hover:border-white/28 hover:bg-white/12"
                      >
                        <button
                          type="button"
                          onClick={() => handleSelectOpenWindow(win.appId)}
                          className="flex w-full flex-col gap-3 p-4 text-left"
                        >
                          <div className="flex items-center justify-between gap-2 pr-7">
                            <div className="flex min-w-0 items-center gap-2.5">
                              <AppIcon appId={win.appId} size="sm" />
                              <span className="truncate text-sm font-semibold text-white">
                                {win.title}
                              </span>
                            </div>
                          </div>

                          {/* Stylized miniature window preview */}
                          <div className="flex h-20 flex-col justify-between rounded-xl border border-white/10 bg-black/30 p-3">
                            <div className="flex items-center gap-1.5">
                              <span className="h-2 w-2 rounded-full bg-white/25" />
                              <span className="h-2 w-16 rounded-full bg-white/15" />
                            </div>
                            <div className="flex items-center justify-between text-[11px] text-white/60">
                              <span>
                                {win.isMinimized
                                  ? 'Minimized'
                                  : isFocused
                                    ? 'Focused'
                                    : 'Background'}
                              </span>
                              <span className="font-mono text-[10px]">
                                {win.width}×{win.height}
                              </span>
                            </div>
                          </div>
                        </button>

                        <button
                          type="button"
                          onClick={(event) => {
                            event.stopPropagation();
                            closeApp(win.appId);
                          }}
                          aria-label={`Close ${win.title}`}
                          className="absolute top-3 right-3 flex h-6 w-6 items-center justify-center rounded-full bg-black/45 text-white/75 transition-colors hover:bg-red-500/80 hover:text-white"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </motion.div>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Application Launcher Grid */}
            <section aria-label="Applications" className="space-y-3">
              <h2 className="text-xs font-semibold tracking-wider text-white/60 uppercase">
                Applications
              </h2>
              {filteredApps.length === 0 ? (
                <div className="rounded-2xl border border-white/10 bg-white/6 px-6 py-10 text-center text-sm text-white/65">
                  No applications match &ldquo;{query}&rdquo;.
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
                  {filteredApps.map((app) => (
                    <motion.button
                      key={app.id}
                      type="button"
                      onClick={() => handleLaunchApp(app.id)}
                      whileHover={{ y: -2, scale: 1.02 }}
                      whileTap={{ scale: 0.97 }}
                      transition={GNOME_SPRING}
                      className="flex flex-col items-center gap-2.5 rounded-2xl border border-transparent bg-white/6 px-3 py-4 text-center transition-colors hover:border-white/16 hover:bg-white/12"
                    >
                      <AppIcon appId={app.id} size="lg" />
                      <div className="space-y-0.5">
                        <div className="text-xs font-semibold text-white">
                          {app.shortName}
                        </div>
                        <div className="line-clamp-2 text-[11px] leading-snug text-white/55">
                          {app.description}
                        </div>
                      </div>
                    </motion.button>
                  ))}
                </div>
              )}
            </section>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
