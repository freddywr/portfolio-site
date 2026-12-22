"use client";

import { useEffect, useRef } from "react";

/**
 * A strip that drifts forever. Its content is there twice, and the CSS moves it by exactly half.
 * Under a mouse or keyboard focus it eases down to a crawl, but never stops (Fred, 21 Dec).
 */
export function Ticker({ className, label, children }: { className: string; label: string; children: React.ReactNode }) {
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const strip = box.current?.firstElementChild;
    if (!box.current || !strip) return;
    // With reduced motion the strip stands still. The sideways one then scrolls by hand, so the keyboard must reach it.
    if (matchMedia("(prefers-reduced-motion: reduce)").matches && box.current.scrollWidth > box.current.clientWidth) box.current.tabIndex = 0;
    let rate = 1;
    let target = 1;
    let frame = 0;
    const ease = () => {
      rate += (target - rate) * 0.08;
      strip.getAnimations().forEach((animation) => (animation.playbackRate = rate));
      frame = Math.abs(target - rate) > 0.005 ? requestAnimationFrame(ease) : 0;
    };
    const aim = (speed: number) => () => {
      target = speed;
      if (!frame) frame = requestAnimationFrame(ease);
    };
    const events = new AbortController();
    const { signal } = events;
    box.current.addEventListener("pointerenter", aim(0.2), { signal });
    box.current.addEventListener("pointerleave", aim(1), { signal });
    return () => {
      events.abort();
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div className={className} role="group" aria-label={label} ref={box}>
      {children}
    </div>
  );
}
