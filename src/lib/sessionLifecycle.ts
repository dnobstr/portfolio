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
