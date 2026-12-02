import { useLayoutEffect, useRef, useState } from 'react';
import {
  computeGenieFrame,
  GENIE_DURATION_MS,
  type GenieFrame,
  type Rect2D,
} from '../lib/genieGeometry';
import { DOCK_CLEARANCE, TOP_BAR_HEIGHT } from '../lib/windowLayout';
import type { AppId, WindowInstance } from '../types/window';

export type GeniePhase = 'idle' | 'minimizing' | 'hidden' | 'restoring';

interface UseGenieTransitionOptions {
  win: WindowInstance;
  isFullscreenLayout: boolean;
  animationsEnabled: boolean;
}

interface UseGenieTransitionResult {
  phase: GeniePhase;
  isAnimating: boolean;
  snapshotWindowRect: Rect2D | null;
  stageRect: Rect2D | null;
  windowElRef: React.RefObject<HTMLElement | null>;
  clipContainerRef: React.RefObject<HTMLDivElement | null>;
  contentRef: React.RefObject<HTMLDivElement | null>;
  borderPathRef: React.RefObject<SVGPathElement | null>;
}

function getFallbackWindowRect(
  win: WindowInstance,
  isFullscreenLayout: boolean
): Rect2D {
  if (typeof window === 'undefined') {
    return { x: win.x, y: win.y, width: win.width, height: win.height };
  }
  if (isFullscreenLayout) {
    return {
      x: 0,
      y: TOP_BAR_HEIGHT,
      width: window.innerWidth,
      height: Math.max(
        160,
        window.innerHeight - TOP_BAR_HEIGHT - DOCK_CLEARANCE
      ),
    };
  }
  return { x: win.x, y: win.y, width: win.width, height: win.height };
}

function getTargetDockRect(appId: AppId): Rect2D {
  if (typeof document !== 'undefined') {
    const dockEl = document.querySelector<HTMLElement>(
      `[data-dock-app="${appId}"]`
    );
    if (dockEl) {
      const rect = dockEl.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        return {
          x: rect.left,
          y: rect.top,
          width: rect.width,
          height: rect.height,
        };
      }
    }
  }

  const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 800;
  return {
    x: vw / 2 - 24,
    y: vh - 58,
    width: 48,
    height: 48,
  };
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function applyGenieFrameToDom(
  frame: GenieFrame,
  clipEl: HTMLDivElement | null,
  contentEl: HTMLDivElement | null,
  borderPathEl: SVGPathElement | null
) {
  if (clipEl) {
    clipEl.style.clipPath = `path("${frame.clipPathD}")`;
    clipEl.style.opacity = String(frame.opacity);
  }
  if (contentEl) {
    contentEl.style.transform = `translate3d(${frame.contentTranslateX.toFixed(2)}px, ${frame.contentTranslateY.toFixed(2)}px, 0) scale(${frame.contentScaleX.toFixed(4)}, ${frame.contentScaleY.toFixed(4)})`;
    contentEl.style.transformOrigin = '50% 0%';
  }
  if (borderPathEl) {
    borderPathEl.setAttribute('d', frame.clipPathD);
    borderPathEl.style.opacity = String(frame.borderOpacity);
  }
}

function clearGenieDomStyles(
  clipEl: HTMLDivElement | null,
  contentEl: HTMLDivElement | null,
  borderPathEl: SVGPathElement | null
) {
  if (clipEl) {
    clipEl.style.clipPath = '';
    clipEl.style.opacity = '';
  }
  if (contentEl) {
    contentEl.style.transform = '';
    contentEl.style.transformOrigin = '';
  }
  if (borderPathEl) {
    borderPathEl.removeAttribute('d');
    borderPathEl.style.opacity = '0';
  }
}

export function useGenieTransition({
  win,
  isFullscreenLayout,
  animationsEnabled,
}: UseGenieTransitionOptions): UseGenieTransitionResult {
  const [phase, setPhase] = useState<GeniePhase>(() =>
    win.isMinimized ? 'hidden' : 'idle'
  );
  const [snapshotWindowRect, setSnapshotWindowRect] = useState<Rect2D | null>(
    null
  );
  const [stageRect, setStageRect] = useState<Rect2D | null>(null);

  const windowElRef = useRef<HTMLElement | null>(null);
  const clipContainerRef = useRef<HTMLDivElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);
  const borderPathRef = useRef<SVGPathElement | null>(null);

  const prevMinimizedRef = useRef<boolean>(win.isMinimized);
  const progressRef = useRef<number>(win.isMinimized ? 1 : 0);
  const rafIdRef = useRef<number | null>(null);
  const activeWinRectRef = useRef<Rect2D | null>(null);
  const activeTargetRectRef = useRef<Rect2D | null>(null);

  // Detect transitions of win.isMinimized and kick off minimize or reverse-restore.
  useLayoutEffect(() => {
    const prevMinimized = prevMinimizedRef.current;
    prevMinimizedRef.current = win.isMinimized;

    if (prevMinimized === win.isMinimized) {
      return;
    }

    if (rafIdRef.current !== null) {
      window.cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }

    const shouldAnimate = animationsEnabled && !prefersReducedMotion();

    if (!shouldAnimate) {
      clearGenieDomStyles(
        clipContainerRef.current,
        contentRef.current,
        borderPathRef.current
      );
      progressRef.current = win.isMinimized ? 1 : 0;
      activeWinRectRef.current = null;
      activeTargetRectRef.current = null;
      setSnapshotWindowRect(null);
      setStageRect(null);
      setPhase(win.isMinimized ? 'hidden' : 'idle');
      return;
    }

    const targetRect = getTargetDockRect(win.appId);
    let winRect: Rect2D;

    if (win.isMinimized) {
      // Starting minimize: prefer live on-screen rect unless already mid-flight
      if (activeWinRectRef.current && progressRef.current > 0) {
        winRect = activeWinRectRef.current;
      } else {
        const liveRect = windowElRef.current?.getBoundingClientRect();
        winRect =
          liveRect && liveRect.width > 0 && liveRect.height > 0
            ? {
                x: liveRect.left,
                y: liveRect.top,
                width: liveRect.width,
                height: liveRect.height,
              }
            : getFallbackWindowRect(win, isFullscreenLayout);
      }
    } else {
      // Starting restore: target destination bounds
      winRect =
        activeWinRectRef.current && progressRef.current < 1
          ? activeWinRectRef.current
          : getFallbackWindowRect(win, isFullscreenLayout);
    }

    activeWinRectRef.current = winRect;
    activeTargetRectRef.current = targetRect;

    const initialFrame = computeGenieFrame(
      winRect,
      targetRect,
      progressRef.current
    );
    setSnapshotWindowRect(winRect);
    setStageRect(initialFrame.stageRect);
    setPhase(win.isMinimized ? 'minimizing' : 'restoring');
  }, [win.isMinimized, win.appId, win.x, win.y, win.width, win.height, isFullscreenLayout, animationsEnabled]);

  // Run the 400ms rAF animation whenever phase enters 'minimizing' or 'restoring'.
  useLayoutEffect(() => {
    if (phase !== 'minimizing' && phase !== 'restoring') {
      return;
    }

    const winRect = activeWinRectRef.current;
    const targetRect = activeTargetRectRef.current;
    if (!winRect || !targetRect) {
      setPhase(win.isMinimized ? 'hidden' : 'idle');
      return;
    }

    const startProgress = progressRef.current;
    const endProgress = phase === 'minimizing' ? 1 : 0;
    const distance = Math.abs(endProgress - startProgress);
    const effectiveDuration = Math.max(16, GENIE_DURATION_MS * distance);

    // Paint initial frame synchronously before the browser paints to prevent any flash.
    const initialFrame = computeGenieFrame(winRect, targetRect, startProgress);
    applyGenieFrameToDom(
      initialFrame,
      clipContainerRef.current,
      contentRef.current,
      borderPathRef.current
    );

    const startTime = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const ratio = Math.min(1, elapsed / effectiveDuration);
      const nextProgress =
        startProgress + (endProgress - startProgress) * ratio;
      progressRef.current = nextProgress;

      const frame = computeGenieFrame(winRect, targetRect, nextProgress);
      applyGenieFrameToDom(
        frame,
        clipContainerRef.current,
        contentRef.current,
        borderPathRef.current
      );

      if (ratio < 1) {
        rafIdRef.current = window.requestAnimationFrame(tick);
      } else {
        rafIdRef.current = null;
        progressRef.current = endProgress;
        if (endProgress === 1) {
          setPhase('hidden');
        } else {
          clearGenieDomStyles(
            clipContainerRef.current,
            contentRef.current,
            borderPathRef.current
          );
          activeWinRectRef.current = null;
          activeTargetRectRef.current = null;
          setSnapshotWindowRect(null);
          setStageRect(null);
          setPhase('idle');
        }
      }
    };

    rafIdRef.current = window.requestAnimationFrame(tick);

    return () => {
      if (rafIdRef.current !== null) {
        window.cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
    };
  }, [phase, win.isMinimized]);

  return {
    phase,
    isAnimating: phase === 'minimizing' || phase === 'restoring',
    snapshotWindowRect,
    stageRect,
    windowElRef,
    clipContainerRef,
    contentRef,
    borderPathRef,
  };
}
