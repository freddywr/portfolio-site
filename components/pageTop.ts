let rising = false;
/** Is the page on its way back to the top? The films leave it alone meanwhile (reel.ts). */
export const isRising = () => rising;

/** Glides the whole page back to the top. Any scroll, touch or key from the visitor stops it. */
export function toTop(ms = 1100) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return scrollTo(0, 0);
  const from = scrollY;
  const began = performance.now();
  const stop = new AbortController();
  const { signal } = stop;
  for (const type of ["wheel", "touchstart", "keydown"]) addEventListener(type, () => stop.abort(), { passive: true, signal });
  signal.addEventListener("abort", () => (rising = false));
  rising = true;
  const step = (now: number) => {
    if (signal.aborted) return;
    const t = Math.min(1, Math.max(0, (now - began) / ms));
    scrollTo(0, from * (t < 0.5 ? 1 - 4 * t ** 3 : (2 - 2 * t) ** 3 / 2));
    if (t < 1) requestAnimationFrame(step);
    else stop.abort();
  };
  requestAnimationFrame(step);
}
