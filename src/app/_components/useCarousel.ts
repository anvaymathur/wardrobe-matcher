"use client";

import { useRef, type MouseEvent, type PointerEvent } from "react";

const SLIDE_MS = 240;
const COMMIT_PX = 56; // drag this far…
const FLICK_PX = 16; // …or a little way, quickly
const FLICK_SPEED = 0.45; // px per ms

/**
 * Finger-following paging for a track of three panels showing the middle one.
 * The drag writes the transform straight to the element (never React state), so
 * nothing re-renders while a finger is down.
 *
 * `onSettle(step)` runs once a slide lands. It must re-centre the content
 * synchronously; the track then jumps back to the middle in the same frame.
 */
export function useCarousel(onSettle: (step: 1 | -1) => void) {
  const track = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; t: number; axis: null | "x" | "y"; dx: number } | null>(null);
  const dragged = useRef(false);
  const sliding = useRef<{ timer: number; step: 1 | -1 } | null>(null);

  const place = (px: number, animate: boolean) => {
    const el = track.current;
    if (!el) return;
    el.style.transition = animate ? `transform ${SLIDE_MS}ms cubic-bezier(0.22, 0.61, 0.36, 1)` : "none";
    el.style.transform = `translate3d(calc(-100% + ${px}px), 0, 0)`;
  };

  const land = (step: 1 | -1) => {
    sliding.current = null;
    onSettle(step);
    place(0, false);
  };

  /** Finish a slide that's still moving, so a quick second swipe isn't lost. */
  const flush = () => {
    const slide = sliding.current;
    if (!slide) return;
    window.clearTimeout(slide.timer);
    land(slide.step);
  };

  const go = (step: 1 | -1) => {
    flush();
    if (!track.current) return;
    place(-step * track.current.offsetWidth, true);
    sliding.current = { step, timer: window.setTimeout(() => land(step), SLIDE_MS) };
  };

  const release = (commit: boolean) => {
    const d = drag.current;
    drag.current = null;
    if (d?.axis !== "x") return;
    window.setTimeout(() => (dragged.current = false)); // only the click this drag causes is ignored
    const distance = Math.abs(d.dx);
    const speed = distance / Math.max(1, performance.now() - d.t);
    if (commit && (distance > COMMIT_PX || (distance > FLICK_PX && speed > FLICK_SPEED))) go(d.dx < 0 ? 1 : -1);
    else place(0, true);
  };

  return {
    track,
    go,
    flush,
    handlers: {
      onPointerDown: (e: PointerEvent) => {
        dragged.current = false;
        if (e.pointerType === "mouse") return; // a mouse has the arrows
        flush();
        drag.current = { x: e.clientX, y: e.clientY, t: performance.now(), axis: null, dx: 0 };
      },
      onPointerMove: (e: PointerEvent) => {
        const d = drag.current;
        if (!d) return;
        const dx = e.clientX - d.x;
        const dy = e.clientY - d.y;
        if (!d.axis && Math.max(Math.abs(dx), Math.abs(dy)) > 8) d.axis = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
        if (d.axis !== "x") return;
        d.dx = dx;
        dragged.current = true;
        place(dx, false);
      },
      onPointerUp: () => release(true),
      onPointerCancel: () => release(false),
      onClickCapture: (e: MouseEvent) => {
        // Letting go over a day at the end of a swipe shouldn't open it.
        if (!dragged.current) return;
        dragged.current = false;
        e.preventDefault();
        e.stopPropagation();
      },
    },
  };
}
