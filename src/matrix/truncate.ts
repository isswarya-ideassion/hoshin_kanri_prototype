export const FONT_FAMILY = 'Arial, Helvetica, sans-serif';

let ctx: CanvasRenderingContext2D | null | undefined;
const widthCache = new Map<string, number>();

/** Pixel width of `text` in the given CSS font. SVG cannot truncate, so we measure with a canvas. */
export function measure(text: string, font = `12px ${FONT_FAMILY}`): number {
  const key = font + '|' + text;
  const hit = widthCache.get(key);
  if (hit !== undefined) return hit;
  if (ctx === undefined) ctx = typeof document === 'undefined' ? null : document.createElement('canvas').getContext('2d');
  let w: number;
  if (ctx) {
    ctx.font = font;
    w = ctx.measureText(text).width;
  } else {
    w = text.length * 6.5; // fallback (tests / no canvas)
  }
  widthCache.set(key, w);
  return w;
}

/** Shortest-possible binary search for the longest prefix that fits, followed by "…". */
export function truncate(text: string, maxWidth: number, font?: string): string {
  if (measure(text, font) <= maxWidth) return text;
  let lo = 0;
  let hi = text.length;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if (measure(text.slice(0, mid).trimEnd() + '…', font) <= maxWidth) lo = mid;
    else hi = mid - 1;
  }
  return lo === 0 ? '…' : text.slice(0, lo).trimEnd() + '…';
}
