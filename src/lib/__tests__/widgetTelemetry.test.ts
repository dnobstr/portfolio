import { describe, expect, it } from 'vitest';
import {
  buildTerminalMeter,
  computeRatioPercent,
  formatUptime,
  readBrowserTelemetry,
} from '../widgetTelemetry';

describe('formatUptime', () => {
  it('formats elapsed seconds into zero-padded HH:MM:SS', () => {
    expect(formatUptime(0)).toBe('00:00:00');
    expect(formatUptime(59)).toBe('00:00:59');
    expect(formatUptime(65)).toBe('00:01:05');
    expect(formatUptime(3661)).toBe('01:01:01');
  });

  it('clamps negative and fractional durations safely', () => {
    expect(formatUptime(-12)).toBe('00:00:00');
    expect(formatUptime(125.9)).toBe('00:02:05');
  });
});

describe('computeRatioPercent', () => {
  it('computes rounded percentages clamped between 0 and 100', () => {
    expect(computeRatioPercent(0, 5)).toBe(0);
    expect(computeRatioPercent(2, 5)).toBe(40);
    expect(computeRatioPercent(3, 4)).toBe(75);
    expect(computeRatioPercent(8, 5)).toBe(100);
    expect(computeRatioPercent(-2, 5)).toBe(0);
  });

  it('returns 0 when total is zero or invalid', () => {
    expect(computeRatioPercent(3, 0)).toBe(0);
    expect(computeRatioPercent(3, -5)).toBe(0);
    expect(computeRatioPercent(Number.NaN, 5)).toBe(0);
  });
});

describe('buildTerminalMeter', () => {
  it('builds deterministic segmented block strings', () => {
    expect(buildTerminalMeter(0, 10)).toBe('░░░░░░░░░░');
    expect(buildTerminalMeter(50, 10)).toBe('█████░░░░░');
    expect(buildTerminalMeter(100, 10)).toBe('██████████');
    expect(buildTerminalMeter(75, 8)).toBe('██████░░');
  });

  it('clamps out-of-range percentages safely', () => {
    expect(buildTerminalMeter(-20, 5)).toBe('░░░░░');
    expect(buildTerminalMeter(140, 5)).toBe('█████');
  });
});

describe('readBrowserTelemetry', () => {
  it('returns a valid telemetry snapshot in Node/non-DOM environments', () => {
    const snapshot = readBrowserTelemetry();
    expect(snapshot.viewportWidth).toBeGreaterThan(0);
    expect(snapshot.viewportHeight).toBeGreaterThan(0);
    expect(snapshot.devicePixelRatio).toBeGreaterThan(0);
    expect(typeof snapshot.online).toBe('boolean');
  });
});
