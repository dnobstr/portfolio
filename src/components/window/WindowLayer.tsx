import { AnimatePresence } from 'framer-motion';
import { useWindowManager } from '../../context/WindowManagerContext';
import { AdwWindow } from './AdwWindow';

interface WindowLayerProps {
  isMobile: boolean;
}

export function WindowLayer({ isMobile }: WindowLayerProps) {
  const { openWindows, focusedAppId } = useWindowManager();

  return (
    <div className="pointer-events-none fixed inset-0 z-10">
      <AnimatePresence>
        {openWindows.map((win) => (
          <AdwWindow
            key={win.appId}
            win={win}
            isFocused={focusedAppId === win.appId}
            isMobile={isMobile}
          />
        ))}
      </AnimatePresence>
    </div>
  );
}
