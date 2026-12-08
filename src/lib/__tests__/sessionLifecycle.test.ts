import { describe, expect, it } from 'vitest';
import {
  BOOT_LOG_LINES,
  getBootTimeline,
  getShutdownTimeline,
  hasExceededWakeDistance,
  resolveScreensaverMedia,
  SCREENSAVER_WAKE_DISTANCE_PX,
  SHUTDOWN_LOG_LINES,
} from '../sessionLifecycle';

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

describe('screensaver helpers', () => {
  it('resolves valid image, gif, and video screensaver URLs', () => {
    expect(
      resolveScreensaverMedia('https://cdn.example.com/loop.mp4', 'video')
    ).toEqual({
      url: 'https://cdn.example.com/loop.mp4',
      mediaType: 'video',
    });

    expect(
      resolveScreensaverMedia('https://cdn.example.com/waves.gif', 'image')
    ).toEqual({
      url: 'https://cdn.example.com/waves.gif',
      mediaType: 'gif',
    });

    expect(
      resolveScreensaverMedia('/portfolio/defaults/default-wallpaper.svg', 'image')
    ).toEqual({
      url: '/portfolio/defaults/default-wallpaper.svg',
      mediaType: 'image',
    });
  });

  it('returns null for empty or unsafe screensaver URLs', () => {
    expect(resolveScreensaverMedia(null, 'image')).toBeNull();
    expect(resolveScreensaverMedia('', 'video')).toBeNull();
    expect(resolveScreensaverMedia('javascript:alert(1)', 'image')).toBeNull();
  });

  it('detects deliberate pointer movement beyond wake threshold', () => {
    const origin = { x: 200, y: 200 };

    expect(hasExceededWakeDistance(origin, { x: 210, y: 210 })).toBe(false);
    expect(
      hasExceededWakeDistance(origin, {
        x: 200 + SCREENSAVER_WAKE_DISTANCE_PX,
        y: 200,
      })
    ).toBe(true);
    expect(hasExceededWakeDistance(origin, { x: 220, y: 220 })).toBe(true);
  });
});

describe('shutdown lifecycle timeline', () => {
  it('provides ordered systemd shutdown service lines', () => {
    expect(SHUTDOWN_LOG_LINES.length).toBeGreaterThanOrEqual(4);
    expect(SHUTDOWN_LOG_LINES[SHUTDOWN_LOG_LINES.length - 1]).toContain(
      'Power Off'
    );
  });

  it('computes a ~1.4s stopping timeline when animations are enabled', () => {
    const timeline = getShutdownTimeline(true);

    expect(timeline.skipToPoweredOff).toBe(false);
    expect(timeline.totalDurationMs).toBe(1400);
    expect(timeline.totalDurationMs).toBe(
      timeline.lineCount * timeline.stepIntervalMs + timeline.completionHoldMs
    );
  });

  it('skips directly to powered-off state when animations are disabled', () => {
    const timeline = getShutdownTimeline(false);

    expect(timeline.skipToPoweredOff).toBe(true);
    expect(timeline.totalDurationMs).toBe(0);
  });
});
