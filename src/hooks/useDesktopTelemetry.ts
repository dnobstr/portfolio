import { useEffect, useRef, useState } from 'react';
import {
  readBrowserTelemetry,
  type BrowserTelemetrySnapshot,
} from '../lib/widgetTelemetry';

export interface DesktopTelemetry extends BrowserTelemetrySnapshot {
  uptimeSeconds: number;
}

export function useDesktopTelemetry(): DesktopTelemetry {
  const startedAtRef = useRef<number>(Date.now());
  const [uptimeSeconds, setUptimeSeconds] = useState<number>(0);
  const [snapshot, setSnapshot] = useState<BrowserTelemetrySnapshot>(
    readBrowserTelemetry
  );

  useEffect(() => {
    const syncUptime = () => {
      const elapsed = Math.floor((Date.now() - startedAtRef.current) / 1000);
      setUptimeSeconds(Math.max(0, elapsed));
    };

    const syncSnapshot = () => {
      setSnapshot(readBrowserTelemetry());
    };

    const handleVisibilityChange = () => {
      if (!document.hidden) {
        syncUptime();
        syncSnapshot();
      }
    };

    const intervalId = window.setInterval(syncUptime, 1000);
    window.addEventListener('resize', syncSnapshot, { passive: true });
    window.addEventListener('online', syncSnapshot);
    window.addEventListener('offline', syncSnapshot);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener('resize', syncSnapshot);
      window.removeEventListener('online', syncSnapshot);
      window.removeEventListener('offline', syncSnapshot);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  return {
    ...snapshot,
    uptimeSeconds,
  };
}
