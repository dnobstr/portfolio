import { describe, expect, it } from 'vitest';
import {
  computeGenieFrame,
  easeInOutBezier,
  evalCubicPoint,
  GENIE_DURATION_MS,
  splitCubicBezierSubsegment,
  type CubicCurve,
  type Rect2D,
} from '../genieGeometry';

const WINDOW_CENTERED: Rect2D = { x: 300, y: 110, width: 740, height: 520 };
const DOCK_ICON: Rect2D = { x: 640, y: 740, width: 48, height: 48 };

describe('easeInOutBezier', () => {
  it('matches ease-in-out boundary and symmetry properties', () => {
    expect(GENIE_DURATION_MS).toBe(400);
    expect(easeInOutBezier(0)).toBe(0);
    expect(easeInOutBezier(1)).toBe(1);
    expect(easeInOutBezier(0.5)).toBeCloseTo(0.5, 4);
    // Slow start (ease-in) and slow end (ease-out)
    expect(easeInOutBezier(0.2)).toBeLessThan(0.2);
    expect(easeInOutBezier(0.8)).toBeGreaterThan(0.8);
    expect(easeInOutBezier(0.2) + easeInOutBezier(0.8)).toBeCloseTo(1, 3);
  });
});

describe('splitCubicBezierSubsegment', () => {
  it('preserves exact points along the parent cubic-bezier curve', () => {
    const curve: CubicCurve = [
      { x: 100, y: 100 },
      { x: 100, y: 300 },
      { x: 400, y: 500 },
      { x: 400, y: 700 },
    ];
    const sub = splitCubicBezierSubsegment(curve, 0.25, 0.75);
    const expectedStart = evalCubicPoint(curve, 0.25);
    const expectedMid = evalCubicPoint(curve, 0.5);
    const expectedEnd = evalCubicPoint(curve, 0.75);

    expect(sub[0].x).toBeCloseTo(expectedStart.x, 3);
    expect(sub[0].y).toBeCloseTo(expectedStart.y, 3);
    expect(evalCubicPoint(sub, 0.5).x).toBeCloseTo(expectedMid.x, 3);
    expect(evalCubicPoint(sub, 0.5).y).toBeCloseTo(expectedMid.y, 3);
    expect(sub[3].x).toBeCloseTo(expectedEnd.x, 3);
    expect(sub[3].y).toBeCloseTo(expectedEnd.y, 3);
  });
});

describe('computeGenieFrame', () => {
  it('starts as the exact unclipped rectangular window at progress = 0', () => {
    const frame = computeGenieFrame(WINDOW_CENTERED, DOCK_ICON, 0);

    expect(frame.topY).toBeCloseTo(WINDOW_CENTERED.y, 3);
    expect(frame.bottomY).toBeCloseTo(
      WINDOW_CENTERED.y + WINDOW_CENTERED.height,
      3
    );
    expect(frame.topWidth).toBeCloseTo(WINDOW_CENTERED.width, 3);
    expect(frame.bottomWidth).toBeCloseTo(WINDOW_CENTERED.width, 3);
    expect(frame.contentScaleX).toBeCloseTo(1, 4);
    expect(frame.contentScaleY).toBeCloseTo(1, 4);
    expect(frame.opacity).toBe(1);
    expect(frame.clipPathD).toContain('C ');
  });

  it('keeps the top edge pinned initially while bottom corners pinch inward', () => {
    // At rawProgress = 0.25, eased progress is ~0.16 (< 0.24 top pin threshold)
    const earlyFrame = computeGenieFrame(WINDOW_CENTERED, DOCK_ICON, 0.25);

    expect(earlyFrame.topY).toBeCloseTo(WINDOW_CENTERED.y, 3);
    expect(earlyFrame.topWidth).toBeCloseTo(WINDOW_CENTERED.width, 3);
    expect(earlyFrame.bottomWidth).toBeLessThan(WINDOW_CENTERED.width * 0.88);
    expect(earlyFrame.bottomY).toBeGreaterThan(
      WINDOW_CENTERED.y + WINDOW_CENTERED.height
    );
  });

  it('tapers horizontally and vertically mid-transition and collapses into target icon at progress = 1', () => {
    const midFrame = computeGenieFrame(WINDOW_CENTERED, DOCK_ICON, 0.65);
    expect(midFrame.topY).toBeGreaterThan(WINDOW_CENTERED.y);
    expect(midFrame.topWidth).toBeLessThan(WINDOW_CENTERED.width);
    expect(midFrame.bottomWidth).toBeLessThan(midFrame.topWidth);
    expect(midFrame.contentScaleX).toBeLessThan(1);
    expect(midFrame.contentScaleY).toBeLessThan(1);

    const endFrame = computeGenieFrame(WINDOW_CENTERED, DOCK_ICON, 1);
    const targetCenterX = DOCK_ICON.x + DOCK_ICON.width / 2;
    const targetAnchorY = DOCK_ICON.y + DOCK_ICON.height * 0.52;

    expect(endFrame.topY).toBeCloseTo(targetAnchorY, 2);
    expect(endFrame.bottomY).toBeCloseTo(targetAnchorY, 2);
    expect((endFrame.topLeftX + endFrame.topRightX) / 2).toBeCloseTo(
      targetCenterX,
      2
    );
    expect(endFrame.topWidth).toBeLessThanOrEqual(4);
    expect(endFrame.opacity).toBe(0);
  });

  it('handles off-center, maximized, and narrow mobile window bounds without NaN', () => {
    const scenarios: Array<{ win: Rect2D; target: Rect2D }> = [
      { win: { x: 24, y: 40, width: 520, height: 400 }, target: { x: 1100, y: 740, width: 48, height: 48 } },
      { win: { x: 860, y: 40, width: 520, height: 400 }, target: { x: 260, y: 740, width: 48, height: 48 } },
      { win: { x: 0, y: 32, width: 1440, height: 792 }, target: { x: 700, y: 840, width: 48, height: 48 } },
      { win: { x: 0, y: 32, width: 375, height: 704 }, target: { x: 164, y: 752, width: 40, height: 40 } },
    ];

    for (const { win, target } of scenarios) {
      for (const progress of [0, 0.2, 0.5, 0.85, 1]) {
        const frame = computeGenieFrame(win, target, progress);
        expect(frame.clipPathD).not.toContain('NaN');
        expect(Number.isFinite(frame.contentTranslateX)).toBe(true);
        expect(Number.isFinite(frame.contentTranslateY)).toBe(true);
        expect(frame.contentScaleX).toBeGreaterThan(0);
        expect(frame.contentScaleY).toBeGreaterThan(0);
        expect(frame.stageRect.width).toBeGreaterThan(0);
        expect(frame.stageRect.height).toBeGreaterThan(0);
      }
    }
  });
});
