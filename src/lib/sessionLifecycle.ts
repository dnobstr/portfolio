import type { ScreensaverType } from '../types/database';
import { inferScreensaverType, sanitizeExternalUrl } from './format';

export const BOOT_LOG_LINES: readonly string[] = [
  'Mounted Libadwaita Design Tokens & Accent Palettes.',
  'Started GNOME Wayland Compositor & Shell Chrome.',
  'Started Adwaita Window Manager & Genie Geometry Engine.',
  'Reached target Local Desktop Preferences.',
  'Started Supabase Portfolio Sync Service.',
  'Started GNOME Display Manager Session Guard.',
  'Reached target Graphical Desktop Interface.',
];

export interface BootTimeline {
  stepIntervalMs: number;
  completionHoldMs: number;
  totalDurationMs: number;
  lineCount: number;
  revealAllImmediately: boolean;
}

export function getBootTimeline(animationsEnabled: boolean): BootTimeline {
  const lineCount = BOOT_LOG_LINES.length;

  if (!animationsEnabled) {
    return {
      stepIntervalMs: 0,
      completionHoldMs: 450,
      totalDurationMs: 450,
      lineCount,
      revealAllImmediately: true,
    };
  }

  const stepIntervalMs = 320;
  const completionHoldMs = 560;

  return {
    stepIntervalMs,
    completionHoldMs,
    totalDurationMs: lineCount * stepIntervalMs + completionHoldMs,
    lineCount,
    revealAllImmediately: false,
  };
}

export const SCREENSAVER_WAKE_GRACE_MS = 600;
export const SCREENSAVER_WAKE_DISTANCE_PX = 24;

export interface ResolvedScreensaverMedia {
  url: string;
  mediaType: ScreensaverType;
}

export interface PointerPoint {
  x: number;
  y: number;
}

export function resolveScreensaverMedia(
  rawUrl: string | null | undefined,
  configuredType?: ScreensaverType | null
): ResolvedScreensaverMedia | null {
  const safeUrl = sanitizeExternalUrl(rawUrl);
  if (!safeUrl) return null;

  const inferred = inferScreensaverType(safeUrl);
  const mediaType: ScreensaverType =
    configuredType === 'video' ||
    configuredType === 'gif' ||
    configuredType === 'image'
      ? configuredType === 'image' && inferred !== 'image'
        ? inferred
        : configuredType
      : inferred;

  return {
    url: safeUrl,
    mediaType,
  };
}

export function hasExceededWakeDistance(
  origin: PointerPoint,
  current: PointerPoint,
  thresholdPx: number = SCREENSAVER_WAKE_DISTANCE_PX
): boolean {
  const dx = current.x - origin.x;
  const dy = current.y - origin.y;
  return dx * dx + dy * dy >= thresholdPx * thresholdPx;
}

export const SHUTDOWN_LOG_LINES: readonly string[] = [
  'Closed Active Desktop Applications.',
  'Stopped Adwaita Window Manager & Compositor.',
  'Stopped GNOME Desktop Session.',
  'Unmounted Portfolio Media Cache.',
  'Reached target System Power Off.',
];

export interface ShutdownTimeline {
  stepIntervalMs: number;
  completionHoldMs: number;
  totalDurationMs: number;
  lineCount: number;
  skipToPoweredOff: boolean;
}

export function getShutdownTimeline(
  animationsEnabled: boolean
): ShutdownTimeline {
  const lineCount = SHUTDOWN_LOG_LINES.length;

  if (!animationsEnabled) {
    return {
      stepIntervalMs: 0,
      completionHoldMs: 0,
      totalDurationMs: 0,
      lineCount,
      skipToPoweredOff: true,
    };
  }

  const stepIntervalMs = 220;
  const completionHoldMs = 300;

  return {
    stepIntervalMs,
    completionHoldMs,
    totalDurationMs: lineCount * stepIntervalMs + completionHoldMs,
    lineCount,
    skipToPoweredOff: false,
  };
}
