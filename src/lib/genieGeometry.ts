export const GENIE_DURATION_MS = 400;

export interface Point2D {
  x: number;
  y: number;
}

export interface Rect2D {
  x: number;
  y: number;
  width: number;
  height: number;
}

export type CubicCurve = readonly [Point2D, Point2D, Point2D, Point2D];

export interface GenieFrame {
  stageRect: Rect2D;
  clipPathD: string;
  topY: number;
  bottomY: number;
  topLeftX: number;
  topRightX: number;
  bottomLeftX: number;
  bottomRightX: number;
  topWidth: number;
  bottomWidth: number;
  contentTranslateX: number;
  contentTranslateY: number;
  contentScaleX: number;
  contentScaleY: number;
  opacity: number;
  borderOpacity: number;
}

const STAGE_PADDING = 4;
const PINCH_END_P = 0.45;
const BOTTOM_SLIDE_END_P = 0.55;
const TOP_PIN_END_P = 0.24;

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function lerpPoint(a: Point2D, b: Point2D, t: number): Point2D {
  return {
    x: lerp(a.x, b.x, t),
    y: lerp(a.y, b.y, t),
  };
}

function smoothstep(t: number): number {
  const c = clamp(t, 0, 1);
  return c * c * (3 - 2 * c);
}

function sampleCubic1D(p1: number, p2: number, u: number): number {
  const inv = 1 - u;
  return 3 * inv * inv * u * p1 + 3 * inv * u * u * p2 + u * u * u;
}

function sampleCubicDerivative1D(p1: number, p2: number, u: number): number {
  const inv = 1 - u;
  return (
    3 * inv * inv * p1 + 6 * inv * u * (p2 - p1) + 3 * u * u * (1 - p2)
  );
}

/**
 * Exact solver for CSS `ease-in-out` = `cubic-bezier(0.42, 0, 0.58, 1)`.
 */
export function easeInOutBezier(rawT: number): number {
  const t = clamp(rawT, 0, 1);
  if (t === 0 || t === 1) return t;

  const x1 = 0.42;
  const y1 = 0;
  const x2 = 0.58;
  const y2 = 1;

  let u = t;
  for (let i = 0; i < 6; i += 1) {
    const xErr = sampleCubic1D(x1, x2, u) - t;
    if (Math.abs(xErr) < 1e-6) break;
    const dx = sampleCubicDerivative1D(x1, x2, u);
    if (Math.abs(dx) < 1e-6) break;
    u = clamp(u - xErr / dx, 0, 1);
  }

  // Bisection fallback for guaranteed precision near endpoints
  let lo = 0;
  let hi = 1;
  if (Math.abs(sampleCubic1D(x1, x2, u) - t) > 1e-5) {
    u = t;
    for (let i = 0; i < 16; i += 1) {
      const midX = sampleCubic1D(x1, x2, u);
      if (Math.abs(midX - t) < 1e-6) break;
      if (midX < t) {
        lo = u;
      } else {
        hi = u;
      }
      u = (lo + hi) / 2;
    }
  }

  return sampleCubic1D(y1, y2, u);
}

export function evalCubicPoint(curve: CubicCurve, u: number): Point2D {
  const t = clamp(u, 0, 1);
  const inv = 1 - t;
  const b0 = inv * inv * inv;
  const b1 = 3 * inv * inv * t;
  const b2 = 3 * inv * t * t;
  const b3 = t * t * t;
  return {
    x:
      b0 * curve[0].x +
      b1 * curve[1].x +
      b2 * curve[2].x +
      b3 * curve[3].x,
    y:
      b0 * curve[0].y +
      b1 * curve[1].y +
      b2 * curve[2].y +
      b3 * curve[3].y,
  };
}

function splitCubicAt(
  curve: CubicCurve,
  t: number
): { left: CubicCurve; right: CubicCurve } {
  const [p0, p1, p2, p3] = curve;
  const q0 = lerpPoint(p0, p1, t);
  const q1 = lerpPoint(p1, p2, t);
  const q2 = lerpPoint(p2, p3, t);
  const r0 = lerpPoint(q0, q1, t);
  const r1 = lerpPoint(q1, q2, t);
  const s = lerpPoint(r0, r1, t);
  return {
    left: [p0, q0, r0, s],
    right: [s, r1, q2, p3],
  };
}

/**
 * Extracts the exact cubic-bezier subsegment of `curve` over `[u0, u1]`
 * using De Casteljau subdivision.
 */
export function splitCubicBezierSubsegment(
  curve: CubicCurve,
  u0: number,
  u1: number
): CubicCurve {
  const start = clamp(u0, 0, 1);
  const end = clamp(u1, start, 1);

  if (end - start < 1e-6) {
    const pt = evalCubicPoint(curve, start);
    return [pt, pt, pt, pt];
  }

  const { left } = splitCubicAt(curve, end);
  if (start <= 1e-6) {
    return left;
  }

  const relativeStart = clamp(start / end, 0, 1);
  return splitCubicAt(left, relativeStart).right;
}

function fmt(n: number): string {
  return Number.isFinite(n) ? n.toFixed(2) : '0.00';
}

export function computeStageRect(
  windowRect: Rect2D,
  targetRect: Rect2D
): Rect2D {
  const minX = Math.min(windowRect.x, targetRect.x) - STAGE_PADDING;
  const minY = Math.min(windowRect.y, targetRect.y) - STAGE_PADDING;
  const maxX =
    Math.max(
      windowRect.x + windowRect.width,
      targetRect.x + targetRect.width
    ) + STAGE_PADDING;
  const maxY =
    Math.max(
      windowRect.y + windowRect.height,
      targetRect.y + targetRect.height
    ) + STAGE_PADDING;

  return {
    x: minX,
    y: minY,
    width: Math.max(1, maxX - minX),
    height: Math.max(1, maxY - minY),
  };
}

/**
 * Computes a single frame of the macOS Genie minimize/restore funnel.
 *
 * - `rawProgress = 0`: exact rectangular window at `windowRect`.
 * - `rawProgress ∈ (0, 0.24]` (eased): top edge stays pinned at `windowRect.y`
 *   while bottom corners pinch inward along cubic-bezier S-curves toward `targetRect`.
 * - `rawProgress → 1`: top edge glides down the curved funnel until collapsing
 *   completely into `targetRect` center coordinates.
 */
export function computeGenieFrame(
  rawWindowRect: Rect2D,
  rawTargetRect: Rect2D,
  rawProgress: number
): GenieFrame {
  const windowRect: Rect2D = {
    x: rawWindowRect.x,
    y: rawWindowRect.y,
    width: Math.max(1, rawWindowRect.width),
    height: Math.max(1, rawWindowRect.height),
  };
  const targetRect: Rect2D = {
    x: rawTargetRect.x,
    y: rawTargetRect.y,
    width: Math.max(1, rawTargetRect.width),
    height: Math.max(1, rawTargetRect.height),
  };

  const p = easeInOutBezier(rawProgress);
  const stageRect = computeStageRect(windowRect, targetRect);

  const winLeft = windowRect.x;
  const winRight = windowRect.x + windowRect.width;
  const winTop = windowRect.y;
  const winBottom = windowRect.y + windowRect.height;

  const targetCenterX = targetRect.x + targetRect.width / 2;
  const targetAnchorY = Math.max(
    winTop + 16,
    targetRect.y + targetRect.height * 0.52
  );
  const totalDrop = Math.max(1, targetAnchorY - winTop);
  const initialBottomU = clamp((winBottom - winTop) / totalDrop, 0.05, 1);

  // Stage 1: pinch bottom corners inward along smooth S-curve rails
  const pinch = smoothstep(clamp(p / PINCH_END_P, 0, 1));
  const neckHalfWidth = lerp(
    Math.max(8, targetRect.width * 0.3),
    1.5,
    clamp((p - 0.5) / 0.5, 0, 1)
  );
  const targetLeftX = targetCenterX - neckHalfWidth;
  const targetRightX = targetCenterX + neckHalfWidth;

  const railEndLeftX = lerp(winLeft, targetLeftX, pinch);
  const railEndRightX = lerp(winRight, targetRightX, pinch);

  // Control points at 1/3 and 2/3 of totalDrop ensure B_y(u) is strictly linear
  // in u while B_x(u) traces a canonical smooth cubic Hermite S-curve funnel.
  const yOneThird = winTop + totalDrop / 3;
  const yTwoThirds = winTop + (2 * totalDrop) / 3;

  const leftRail: CubicCurve = [
    { x: winLeft, y: winTop },
    { x: winLeft, y: yOneThird },
    { x: railEndLeftX, y: yTwoThirds },
    { x: railEndLeftX, y: targetAnchorY },
  ];

  const rightRail: CubicCurve = [
    { x: winRight, y: winTop },
    { x: winRight, y: yOneThird },
    { x: railEndRightX, y: yTwoThirds },
    { x: railEndRightX, y: targetAnchorY },
  ];

  // Bottom edge advances toward target icon while top edge stays pinned initially
  const bottomSlide = smoothstep(clamp(p / BOTTOM_SLIDE_END_P, 0, 1));
  const topSlide = smoothstep(
    clamp((p - TOP_PIN_END_P) / (1 - TOP_PIN_END_P), 0, 1)
  );

  const uTop = topSlide;
  const uBottom = Math.max(uTop, lerp(initialBottomU, 1, bottomSlide));

  const leftSub = splitCubicBezierSubsegment(leftRail, uTop, uBottom);
  const rightSub = splitCubicBezierSubsegment(rightRail, uTop, uBottom);

  const topLeft = leftSub[0];
  const topRight = rightSub[0];
  const bottomRight = rightSub[3];
  const bottomLeft = leftSub[3];

  const toLocal = (pt: Point2D): Point2D => ({
    x: pt.x - stageRect.x,
    y: pt.y - stageRect.y,
  });

  const tl = toLocal(topLeft);
  const tr = toLocal(topRight);
  const r1 = toLocal(rightSub[1]);
  const r2 = toLocal(rightSub[2]);
  const br = toLocal(bottomRight);
  const bl = toLocal(bottomLeft);
  const l2 = toLocal(leftSub[2]);
  const l1 = toLocal(leftSub[1]);

  const clipPathD =
    `M ${fmt(tl.x)} ${fmt(tl.y)} ` +
    `L ${fmt(tr.x)} ${fmt(tr.y)} ` +
    `C ${fmt(r1.x)} ${fmt(r1.y)}, ${fmt(r2.x)} ${fmt(r2.y)}, ${fmt(br.x)} ${fmt(br.y)} ` +
    `L ${fmt(bl.x)} ${fmt(bl.y)} ` +
    `C ${fmt(l2.x)} ${fmt(l2.y)}, ${fmt(l1.x)} ${fmt(l1.y)}, ${fmt(tl.x)} ${fmt(tl.y)} Z`;

  const topY = topLeft.y;
  const bottomY = bottomLeft.y;
  const topWidth = Math.max(0, topRight.x - topLeft.x);
  const bottomWidth = Math.max(0, bottomRight.x - bottomLeft.x);
  const currentHeight = Math.max(0, bottomY - topY);

  const topCenterX = (topLeft.x + topRight.x) / 2;
  const bottomCenterX = (bottomLeft.x + bottomRight.x) / 2;
  const visualCenterX = topCenterX * 0.62 + bottomCenterX * 0.38;

  const avgWidth = topWidth * 0.55 + bottomWidth * 0.45;
  const contentScaleX = clamp(avgWidth / windowRect.width, 0.02, 1);
  const contentScaleY = clamp(currentHeight / windowRect.height, 0.02, 1);
  const contentTranslateX =
    visualCenterX - windowRect.width / 2 - stageRect.x;
  const contentTranslateY = topY - stageRect.y;

  const opacity = p < 0.82 ? 1 : clamp(1 - (p - 0.82) / 0.18, 0, 1);
  const borderOpacity = p < 0.05 ? p / 0.05 : opacity;

  return {
    stageRect,
    clipPathD,
    topY,
    bottomY,
    topLeftX: topLeft.x,
    topRightX: topRight.x,
    bottomLeftX: bottomLeft.x,
    bottomRightX: bottomRight.x,
    topWidth,
    bottomWidth,
    contentTranslateX,
    contentTranslateY,
    contentScaleX,
    contentScaleY,
    opacity,
    borderOpacity,
  };
}
