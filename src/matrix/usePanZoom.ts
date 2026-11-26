import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { RefObject } from 'react';

export interface View {
  x: number;
  y: number;
  k: number;
}

const MIN_K = 0.15;
const MAX_K = 4;
const DRAG_THRESHOLD = 4; // px of movement before a press counts as a drag rather than a click
const clamp = (k: number) => Math.min(MAX_K, Math.max(MIN_K, k));

/**
 * Pan/zoom for a fixed-size content box (contentW × contentH in content units) inside a container.
 * Ctrl+wheel and pinch zoom about the pointer, drag pans, plain wheel pans, `fit` centres the content.
 */
export function usePanZoom(containerRef: RefObject<HTMLElement | null>, contentW: number, contentH: number) {
  const [view, setView] = useState<View>({ x: 0, y: 0, k: 1 });
  const viewRef = useRef(view);
  const userAdjusted = useRef(false);
  const suppressClick = useRef(false);

  const apply = useCallback((v: View) => {
    viewRef.current = v;
    setView(v);
  }, []);

  const fit = useCallback(() => {
    const el = containerRef.current;
    if (!el || el.clientWidth === 0 || el.clientHeight === 0) return;
    const k = clamp(Math.min(el.clientWidth / contentW, el.clientHeight / contentH) * 0.96);
    userAdjusted.current = false;
    apply({ k, x: (el.clientWidth - contentW * k) / 2, y: (el.clientHeight - contentH * k) / 2 });
  }, [containerRef, contentW, contentH, apply]);

  // Fit on load, and whenever the canvas size changes.
  useLayoutEffect(fit, [fit]);

  // While the user has not zoomed or panned, keep the view fitted when the container resizes.
  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => {
      if (!userAdjusted.current) fit();
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [containerRef, fit]);

  /** Zoom by `factor`, keeping the content point under (px, py) — container coordinates — fixed. */
  const zoomAt = useCallback(
    (factor: number, px: number, py: number) => {
      const v = viewRef.current;
      const k = clamp(v.k * factor);
      const f = k / v.k;
      userAdjusted.current = true;
      apply({ k, x: px - (px - v.x) * f, y: py - (py - v.y) * f });
    },
    [apply],
  );

  const zoomBy = useCallback(
    (factor: number) => {
      const el = containerRef.current;
      if (el) zoomAt(factor, el.clientWidth / 2, el.clientHeight / 2);
    },
    [containerRef, zoomAt],
  );

  // Wheel needs a non-passive native listener so Ctrl+wheel can cancel the browser's page zoom.
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const rect = el.getBoundingClientRect();
      if (e.ctrlKey || e.metaKey) {
        zoomAt(Math.exp(-e.deltaY * 0.0015), e.clientX - rect.left, e.clientY - rect.top);
      } else {
        const v = viewRef.current;
        userAdjusted.current = true;
        apply({ ...v, x: v.x - e.deltaX, y: v.y - e.deltaY });
      }
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [containerRef, zoomAt, apply]);

  // Pointer handling: one pointer pans, two pointers pinch. Move/up listeners live on `window` (instead
  // of pointer capture) so that clicks on bars and cells still reach their own targets.
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const gesture = useRef({ moved: 0, lastDist: 0 });

  useEffect(() => {
    const el = containerRef.current;
    const move = (ev: PointerEvent) => {
      const prev = pointers.current.get(ev.pointerId);
      if (!prev || !el) return;
      const next = { x: ev.clientX, y: ev.clientY };
      pointers.current.set(ev.pointerId, next);
      if (pointers.current.size === 1) {
        gesture.current.moved += Math.abs(next.x - prev.x) + Math.abs(next.y - prev.y);
        if (gesture.current.moved > DRAG_THRESHOLD) {
          suppressClick.current = true;
          userAdjusted.current = true;
          const v = viewRef.current;
          apply({ ...v, x: v.x + next.x - prev.x, y: v.y + next.y - prev.y });
        }
      } else if (pointers.current.size === 2) {
        const [p, q] = [...pointers.current.values()];
        const dist = Math.hypot(p.x - q.x, p.y - q.y);
        if (gesture.current.lastDist > 0) {
          const rect = el.getBoundingClientRect();
          suppressClick.current = true;
          zoomAt(dist / gesture.current.lastDist, (p.x + q.x) / 2 - rect.left, (p.y + q.y) / 2 - rect.top);
        }
        gesture.current.lastDist = dist;
      }
    };
    const up = (ev: PointerEvent) => {
      pointers.current.delete(ev.pointerId);
      gesture.current.lastDist = 0;
      if (pointers.current.size === 0) {
        // The click event (if any) fires right after pointerup; clear the flag once it has passed.
        setTimeout(() => (suppressClick.current = false), 0);
      }
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
    };
  }, [containerRef, zoomAt, apply]);

  const onPointerDown = useCallback((e: React.PointerEvent) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if ((e.target as Element).closest('[data-nopan]')) return;
    if (pointers.current.size === 0) gesture.current.moved = 0;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    gesture.current.lastDist = 0;
  }, []);

  /** Capture-phase click filter: swallows the click that ends a drag. */
  const onClickCapture = useCallback((e: React.MouseEvent) => {
    if (suppressClick.current) {
      e.stopPropagation();
      suppressClick.current = false;
    }
  }, []);

  return { view, fit, zoomBy, handlers: { onPointerDown, onClickCapture } };
}
