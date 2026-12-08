import { describe, expect, it } from 'vitest';
import { BOOT_LOG_LINES, getBootTimeline } from '../sessionLifecycle';

describe('boot lifecycle timeline', () => {
  it('provides ordered systemd-style boot service lines', () => {
    expect(BOOT_LOG_LINES.length).toBeGreaterThanOrEqual(5);
    expect(BOOT_LOG_LINES.every((line) => line.trim().length > 0)).toBe(true);
    expect(BOOT_LOG_LINES[BOOT_LOG_LINES.length - 1]).toContain('Graphical');
  });

  it('computes a ~2.8s paced timeline when animations are enabled', () => {
    const timeline = getBootTimeline(true);

    expect(timeline.revealAllImmediately).toBe(false);
    expect(timeline.lineCount).toBe(BOOT_LOG_LINES.length);
    expect(timeline.stepIntervalMs).toBeGreaterThan(0);
    expect(timeline.totalDurationMs).toBe(2800);
    expect(timeline.totalDurationMs).toBe(
      timeline.lineCount * timeline.stepIntervalMs + timeline.completionHoldMs
    );
  });

  it('shortens and reveals all lines immediately when animations are disabled', () => {
    const timeline = getBootTimeline(false);

    expect(timeline.revealAllImmediately).toBe(true);
    expect(timeline.stepIntervalMs).toBe(0);
    expect(timeline.totalDurationMs).toBeLessThanOrEqual(500);
    expect(timeline.lineCount).toBe(BOOT_LOG_LINES.length);
  });
});
