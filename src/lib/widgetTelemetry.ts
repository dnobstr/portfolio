export interface BrowserTelemetrySnapshot {
  viewportWidth: number;
  viewportHeight: number;
  devicePixelRatio: number;
  online: boolean;
  cpuCores: number | null;
  connectionType: string | null;
}

interface NavigatorConnectionLike {
  effectiveType?: string;
}

export function formatUptime(elapsedSeconds: number): string {
  const safeSeconds = Math.max(0, Math.floor(elapsedSeconds));
  const hours = Math.floor(safeSeconds / 3600);
  const minutes = Math.floor((safeSeconds % 3600) / 60);
  const seconds = safeSeconds % 60;

  return [hours, minutes, seconds]
    .map((unit) => String(unit).padStart(2, '0'))
    .join(':');
}

export function computeRatioPercent(value: number, total: number): number {
  if (!Number.isFinite(value) || !Number.isFinite(total) || total <= 0) {
    return 0;
  }
  const raw = Math.round((value / total) * 100);
  return Math.max(0, Math.min(100, raw));
}

export function buildTerminalMeter(percent: number, segments = 10): string {
  const safeSegments = Math.max(1, Math.floor(segments));
  const clampedPercent = Math.max(0, Math.min(100, percent));
  const filled = Math.round((clampedPercent / 100) * safeSegments);
  return `${'█'.repeat(filled)}${'░'.repeat(safeSegments - filled)}`;
}

export function readBrowserTelemetry(): BrowserTelemetrySnapshot {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return {
      viewportWidth: 1280,
      viewportHeight: 800,
      devicePixelRatio: 1,
      online: true,
      cpuCores: null,
      connectionType: null,
    };
  }

  const connection = (
    navigator as Navigator & { connection?: NavigatorConnectionLike }
  ).connection;

  return {
    viewportWidth: window.innerWidth,
    viewportHeight: window.innerHeight,
    devicePixelRatio: Number.isFinite(window.devicePixelRatio)
      ? window.devicePixelRatio
      : 1,
    online: navigator.onLine,
    cpuCores:
      typeof navigator.hardwareConcurrency === 'number' &&
      navigator.hardwareConcurrency > 0
        ? navigator.hardwareConcurrency
        : null,
    connectionType:
      typeof connection?.effectiveType === 'string' &&
      connection.effectiveType.trim().length > 0
        ? connection.effectiveType
        : null,
  };
}
