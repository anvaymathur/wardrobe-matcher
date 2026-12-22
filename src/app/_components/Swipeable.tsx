"use client";

import { useRef, type PointerEvent, type ReactNode } from "react";

/**
 * Follows a sideways drag and calls back once it passes the threshold. The
 * position is written straight to the element, so nothing re-renders while a
 * finger is down. Vertical scrolling and taps work as usual; a side without a
 * callback doesn't move.
 */
export function Swipeable({
  onSwipeLeft,
  onSwipeRight,
  threshold = 72,
  rotate = false,
  behind,
  className = "",
  children,
}: {
  onSwipeLeft?: () => void;
  onSwipeRight?: () => void;
  threshold?: number;
  rotate?: boolean;
  /** Shown underneath as the content slides away. */
  behind?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  const surface = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; axis: null | "x" | "y"; dx: number } | null>(null);
  const swiped = useRef(false);

  const place = (dx: number, animate: boolean) => {
    const el = surface.current;
    if (!el) return;
    el.style.transition = animate ? "transform 0.22s ease" : "none";
    el.style.transform = dx ? `translateX(${dx}px)${rotate ? ` rotate(${dx * 0.03}deg)` : ""}` : "";
  };

  const onPointerDown = (e: PointerEvent) => {
    swiped.current = false;
    if (e.button === 0) drag.current = { x: e.clientX, y: e.clientY, axis: null, dx: 0 };
  };
  const onPointerMove = (e: PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    if (!d.axis && Math.max(Math.abs(dx), Math.abs(dy)) > 8) {
      d.axis = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
      if (d.axis === "x") e.currentTarget.setPointerCapture(e.pointerId);
    }
    if (d.axis !== "x") return;
    d.dx = (dx > 0 ? onSwipeRight : onSwipeLeft) ? dx : 0;
    swiped.current = true;
    place(d.dx, false);
  };
  const end = (commit: boolean) => {
    const d = drag.current;
    drag.current = null;
    if (d?.axis !== "x") return;
    window.setTimeout(() => (swiped.current = false)); // only the click this swipe causes is ignored
    place(0, true);
    if (commit && d.dx > threshold) onSwipeRight?.();
    if (commit && d.dx < -threshold) onSwipeLeft?.();
  };

  return (
    <div className={`relative ${className}`}>
      {behind}
      <div
        ref={surface}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={() => end(true)}
        onPointerCancel={() => end(false)}
        onDragStart={(e) => e.preventDefault()}
        onClickCapture={(e) => {
          // Letting go over a link at the end of a swipe shouldn't open it.
          if (!swiped.current) return;
          swiped.current = false;
          e.preventDefault();
          e.stopPropagation();
        }}
        className="relative touch-pan-y"
      >
        {children}
      </div>
    </div>
  );
}
