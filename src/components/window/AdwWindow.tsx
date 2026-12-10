import { useRef } from 'react';
import { motion } from 'framer-motion';
import { Copy, Minus, Square, X } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { useWindowManager } from '../../context/WindowManagerContext';
import { useGenieTransition } from '../../hooks/useGenieTransition';
import { GNOME_SPRING } from '../../lib/adwaita';
import {
  computeResizedBounds,
  DOCK_CLEARANCE,
  TOP_BAR_HEIGHT,
  type ResizeDirection,
} from '../../lib/windowLayout';
import type { WindowBounds, WindowInstance } from '../../types/window';
import { AppIcon } from '../shell/AppIcon';
import { AppContent } from '../apps/AppContent';

interface AdwWindowProps {
  win: WindowInstance;
  isFocused: boolean;
  isMobile: boolean;
}

interface DragSession {
  pointerId: number;
  startClientX: number;
  startClientY: number;
  startX: number;
  startY: number;
}

interface ResizeSession {
  pointerId: number;
  direction: ResizeDirection;
  startClientX: number;
  startClientY: number;
  startBounds: WindowBounds;
}

const RESIZE_HANDLES: ReadonlyArray<{
  direction: ResizeDirection;
  className: string;
}> = [
  { direction: 'north', className: '-top-1 right-3 left-3 h-2 cursor-ns-resize' },
  {
    direction: 'south',
    className: '-bottom-1 right-3 left-3 h-2 cursor-ns-resize',
  },
  { direction: 'east', className: 'top-3 -right-1 bottom-3 w-2 cursor-ew-resize' },
  { direction: 'west', className: 'top-3 bottom-3 -left-1 w-2 cursor-ew-resize' },
  {
    direction: 'north-west',
    className: '-top-1 -left-1 h-3.5 w-3.5 cursor-nwse-resize',
  },
  {
    direction: 'north-east',
    className: '-top-1 -right-1 h-3.5 w-3.5 cursor-nesw-resize',
  },
  {
    direction: 'south-west',
    className: '-bottom-1 -left-1 h-3.5 w-3.5 cursor-nesw-resize',
  },
  {
    direction: 'south-east',
    className: '-right-1 -bottom-1 h-3.5 w-3.5 cursor-nwse-resize',
  },
];

export function AdwWindow({ win, isFocused, isMobile }: AdwWindowProps) {
  const { animationsEnabled } = useTheme();
  const {
    focusApp,
    closeApp,
    minimizeApp,
    toggleMaximizeApp,
    moveWindow,
    resizeWindow,
  } = useWindowManager();

  const dragSessionRef = useRef<DragSession | null>(null);
  const resizeSessionRef = useRef<ResizeSession | null>(null);

  const isFullscreenLayout = isMobile || win.isMaximized;

  const {
    phase,
    isAnimating,
    snapshotWindowRect,
    stageRect,
    windowElRef,
    clipContainerRef,
    contentRef,
    borderPathRef,
  } = useGenieTransition({
    win,
    isFullscreenLayout,
    animationsEnabled,
  });

  const isHidden = phase === 'hidden';
  const showGenieStage =
    isAnimating && stageRect !== null && snapshotWindowRect !== null;

  const handleWindowPointerDown = () => {
    if (isAnimating || isHidden) return;
    if (!isFocused) {
      focusApp(win.appId);
    }
  };

  const handleHeaderPointerDown = (
    event: React.PointerEvent<HTMLElement>
  ) => {
    if (isAnimating || isHidden) return;
    if (event.button !== 0) return;
    if ((event.target as HTMLElement).closest('button')) return;

    focusApp(win.appId);
    if (isFullscreenLayout) return;

    event.currentTarget.setPointerCapture(event.pointerId);
    dragSessionRef.current = {
      pointerId: event.pointerId,
      startClientX: event.clientX,
      startClientY: event.clientY,
      startX: win.x,
      startY: win.y,
    };
  };

  const handleHeaderPointerMove = (
    event: React.PointerEvent<HTMLElement>
  ) => {
    const session = dragSessionRef.current;
    if (!session || session.pointerId !== event.pointerId) return;

    const deltaX = event.clientX - session.startClientX;
    const deltaY = event.clientY - session.startClientY;
    moveWindow(win.appId, session.startX + deltaX, session.startY + deltaY);
  };

  const handleHeaderPointerEnd = (event: React.PointerEvent<HTMLElement>) => {
    const session = dragSessionRef.current;
    if (!session || session.pointerId !== event.pointerId) return;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    dragSessionRef.current = null;
  };

  const handleHeaderDoubleClick = (event: React.MouseEvent<HTMLElement>) => {
    if (isMobile || isAnimating || isHidden) return;
    if ((event.target as HTMLElement).closest('button')) return;
    toggleMaximizeApp(win.appId);
  };

  const handleResizePointerDown = (
    direction: ResizeDirection,
    event: React.PointerEvent<HTMLDivElement>
  ) => {
    if (event.button !== 0 || isFullscreenLayout || isAnimating || isHidden) {
      return;
    }
    event.stopPropagation();
    focusApp(win.appId);

    event.currentTarget.setPointerCapture(event.pointerId);
    resizeSessionRef.current = {
      pointerId: event.pointerId,
      direction,
      startClientX: event.clientX,
      startClientY: event.clientY,
      startBounds: {
        x: win.x,
        y: win.y,
        width: win.width,
        height: win.height,
      },
    };
  };

  const handleResizePointerMove = (
    event: React.PointerEvent<HTMLDivElement>
  ) => {
    const session = resizeSessionRef.current;
    if (!session || session.pointerId !== event.pointerId) return;

    const deltaX = event.clientX - session.startClientX;
    const deltaY = event.clientY - session.startClientY;
    const nextBounds = computeResizedBounds(
      session.startBounds,
      session.direction,
      deltaX,
      deltaY,
      win.minWidth,
      win.minHeight,
      { width: window.innerWidth, height: window.innerHeight }
    );
    resizeWindow(win.appId, nextBounds);
  };

  const handleResizePointerEnd = (
    event: React.PointerEvent<HTMLDivElement>
  ) => {
    const session = resizeSessionRef.current;
    if (!session || session.pointerId !== event.pointerId) return;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    resizeSessionRef.current = null;
  };

  const sectionStyle: React.CSSProperties = showGenieStage
    ? {
        left: stageRect.x,
        top: stageRect.y,
        width: stageRect.width,
        height: stageRect.height,
        zIndex: win.zIndex,
      }
    : isFullscreenLayout
      ? {
          left: 0,
          right: 0,
          top: TOP_BAR_HEIGHT,
          bottom: DOCK_CLEARANCE,
          zIndex: win.zIndex,
          boxShadow: 'none',
        }
      : {
          left: win.x,
          top: win.y,
          width: win.width,
          height: win.height,
          zIndex: win.zIndex,
          boxShadow: isFocused
            ? 'var(--adw-window-shadow)'
            : 'var(--adw-window-shadow-unfocused)',
        };

  const sectionClassName = isHidden
    ? 'hidden'
    : showGenieStage
      ? 'pointer-events-none fixed overflow-visible'
      : `adw-window pointer-events-auto fixed flex flex-col overflow-hidden ${
          isFullscreenLayout ? 'rounded-none border-x-0' : 'rounded-2xl'
        }`;

  return (
    <motion.section
      ref={windowElRef}
      role="region"
      aria-label={win.title}
      aria-hidden={isHidden || undefined}
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={isHidden ? { opacity: 0 } : { opacity: 0, scale: 0.95 }}
      transition={GNOME_SPRING}
      onPointerDown={handleWindowPointerDown}
      className={sectionClassName}
      style={sectionStyle}
    >
      {/* Genie Clip Container (transparent flex wrapper when idle) */}
      <div
        ref={clipContainerRef}
        className={
          showGenieStage
            ? 'absolute inset-0 will-change-[clip-path,opacity]'
            : 'flex min-h-0 flex-1 flex-col'
        }
      >
        {/* Live Window Content Surface (transformed synchronously during Genie) */}
        <div
          ref={contentRef}
          className={
            showGenieStage
              ? `adw-window absolute top-0 left-0 flex flex-col overflow-hidden will-change-transform ${
                  isFullscreenLayout ? 'rounded-none' : 'rounded-2xl'
                }`
              : 'flex min-h-0 flex-1 flex-col'
          }
          style={
            showGenieStage
              ? {
                  width: snapshotWindowRect.width,
                  height: snapshotWindowRect.height,
                }
              : undefined
          }
        >
          {/* Libadwaita Headerbar */}
          <header
            onPointerDown={handleHeaderPointerDown}
            onPointerMove={handleHeaderPointerMove}
            onPointerUp={handleHeaderPointerEnd}
            onPointerCancel={handleHeaderPointerEnd}
            onDoubleClick={handleHeaderDoubleClick}
            className={`relative flex h-11 shrink-0 touch-none items-center justify-between border-b px-3 select-none ${
              isFullscreenLayout || isAnimating
                ? 'cursor-default'
                : 'cursor-grab active:cursor-grabbing'
            }`}
            style={{
              backgroundColor: isFocused
                ? 'var(--adw-header-bg)'
                : 'var(--adw-header-unfocused)',
              borderColor: 'var(--adw-border)',
            }}
          >
            {/* Left App Glyph */}
            <div className="flex items-center gap-2">
              <AppIcon appId={win.appId} variant="glyph" size="sm" />
            </div>

            {/* Centered Title (Libadwaita Signature) */}
            <h1
              className="pointer-events-none absolute left-1/2 max-w-[55%] -translate-x-1/2 truncate text-xs font-semibold tracking-tight sm:text-[13px]"
              style={{
                color: isFocused ? 'var(--adw-fg)' : 'var(--adw-fg-muted)',
              }}
            >
              {win.title}
            </h1>

            {/* Right Window Controls */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => minimizeApp(win.appId)}
                aria-label={`Minimize ${win.title}`}
                title="Minimize"
                className="flex h-6 w-6 items-center justify-center rounded-full transition-colors"
                style={{
                  backgroundColor: 'var(--adw-pill-bg)',
                  color: isFocused ? 'var(--adw-fg)' : 'var(--adw-fg-muted)',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor =
                    'var(--adw-pill-hover)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = 'var(--adw-pill-bg)';
                }}
              >
                <Minus className="h-3.5 w-3.5" />
              </button>

              {!isMobile && (
                <button
                  type="button"
                  onClick={() => toggleMaximizeApp(win.appId)}
                  aria-label={
                    win.isMaximized
                      ? `Restore ${win.title}`
                      : `Maximize ${win.title}`
                  }
                  title={win.isMaximized ? 'Restore' : 'Maximize'}
                  className="flex h-6 w-6 items-center justify-center rounded-full transition-colors"
                  style={{
                    backgroundColor: 'var(--adw-pill-bg)',
                    color: isFocused ? 'var(--adw-fg)' : 'var(--adw-fg-muted)',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor =
                      'var(--adw-pill-hover)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor =
                      'var(--adw-pill-bg)';
                  }}
                >
                  {win.isMaximized ? (
                    <Copy className="h-3 w-3" />
                  ) : (
                    <Square className="h-3 w-3" />
                  )}
                </button>
              )}

              <button
                type="button"
                onClick={() => closeApp(win.appId)}
                aria-label={`Close ${win.title}`}
                title="Close"
                className="flex h-6 w-6 items-center justify-center rounded-full transition-colors"
                style={{
                  backgroundColor: 'var(--adw-pill-bg)',
                  color: isFocused ? 'var(--adw-fg)' : 'var(--adw-fg-muted)',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor =
                    'var(--adw-destructive)';
                  e.currentTarget.style.color = '#ffffff';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = 'var(--adw-pill-bg)';
                  e.currentTarget.style.color = isFocused
                    ? 'var(--adw-fg)'
                    : 'var(--adw-fg-muted)';
                }}
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </header>

          {/* Application Body */}
          <div className="min-h-0 flex-1 overflow-hidden">
            <AppContent win={win} isMobile={isMobile} />
          </div>
        </div>
      </div>

      {/* Curved Genie Funnel Edge Highlight Overlay */}
      {showGenieStage && (
        <svg
          aria-hidden="true"
          width={stageRect.width}
          height={stageRect.height}
          viewBox={`0 0 ${stageRect.width} ${stageRect.height}`}
          className="pointer-events-none absolute inset-0 overflow-visible"
        >
          <path
            ref={borderPathRef}
            fill="none"
            stroke="var(--adw-border-strong)"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
        </svg>
      )}

      {/* 8-Way Resize Handles (Desktop Floating Idle Windows Only) */}
      {phase === 'idle' &&
        !isFullscreenLayout &&
        RESIZE_HANDLES.map(({ direction, className }) => (
          <div
            key={direction}
            aria-hidden="true"
            onPointerDown={(event) => handleResizePointerDown(direction, event)}
            onPointerMove={handleResizePointerMove}
            onPointerUp={handleResizePointerEnd}
            onPointerCancel={handleResizePointerEnd}
            className={`absolute z-10 touch-none ${className}`}
          />
        ))}
    </motion.section>
  );
}
