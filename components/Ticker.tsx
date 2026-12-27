"use client";

import { useEffect, useRef } from "react";

type Props = { className: string; label: string; children: React.ReactNode; drag?: boolean; fromStart?: boolean };

/**
 * A strip that drifts forever. Its content is there twice, and the CSS moves it by exactly half.
 * Under a mouse it eases down to a crawl, but never stops (Fred, 21 Dec).
 * With `drag` it can also be held, pulled sideways and flicked, by mouse, finger or arrow keys (Fred, 26 Dec).
 * With `fromStart` it stands still until it is seen and for two seconds more, then eases off, so its first things are the first ones seen (Fred, 27 Dec).
 */
export function Ticker({ className, label, children, drag, fromStart }: Props) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => (box.current ? drift(box.current, drag, fromStart) : undefined), [drag, fromStart]);
  return (
    // With reduced motion the one you can pull stands still and scrolls by hand, so the keyboard must reach it either way.
    <div className={className} role="group" aria-label={label} tabIndex={drag ? 0 : undefined} ref={box}>
      {children}
    </div>
  );
}

function drift(box: HTMLElement, drag = false, fromStart = false) {
  const strip = box.firstElementChild as HTMLElement | null;
  const move = strip?.getAnimations()[0];
  if (!strip || !move) return; // reduced motion: it stands still
  const events = new AbortController();
  const { signal } = events;
  let rate = 1;
  let target = 1;
  let flick = 0; // pixels a millisecond, dying away after the hand lets go
  let held = false;
  let frame = 0;
  let last = 0;

  const loop = Number(move.effect?.getComputedTiming().duration);
  const pull = (px: number) => {
    const time = (Number(move.currentTime) - (px * loop) / (strip.offsetWidth / 2)) % loop;
    move.currentTime = (time + loop) % loop;
  };
  const step = (now: number) => {
    const ms = Math.min(50, now - last);
    last = now;
    rate = held ? 0 : rate + (target - rate) * 0.08;
    move.playbackRate = rate;
    if (!held) {
      if (Math.abs(flick) > 0.02) pull(flick * ms);
      else flick = 0;
      flick *= 0.95 ** (ms / 16.7);
    }
    frame = held || flick || Math.abs(target - rate) > 0.005 ? requestAnimationFrame(step) : 0;
  };
  const wake = () => {
    if (frame) return;
    last = performance.now();
    frame = requestAnimationFrame(step);
  };

  let wait = 0;
  const seen = new IntersectionObserver((entries) => {
    if (!entries.at(-1)?.isIntersecting) return; // the last one: a busy page gets several at once
    seen.disconnect();
    wait = window.setTimeout(() => {
      rate = 0;
      move.play();
      wake();
    }, 2000);
  });
  if (fromStart) {
    move.pause();
    move.currentTime = 0;
    seen.observe(box);
  }

  box.addEventListener("pointerenter", ({ pointerType }) => {
    if (pointerType !== "mouse") return;
    target = 0.2;
    wake();
  }, { signal });
  box.addEventListener("pointerleave", () => {
    target = 1;
    wake();
  }, { signal });

  if (drag) {
    let x = 0;
    let when = 0;
    box.addEventListener("pointerdown", (event) => {
      if (event.button) return;
      box.setPointerCapture(event.pointerId);
      held = true;
      flick = 0;
      x = event.clientX;
      when = event.timeStamp;
      box.classList.add("held");
      wake();
    }, { signal });
    box.addEventListener("pointermove", (event) => {
      if (!held) return;
      const px = event.clientX - x;
      pull(px);
      flick = flick * 0.4 + (px / Math.max(1, event.timeStamp - when)) * 0.6;
      x = event.clientX;
      when = event.timeStamp;
    }, { signal });
    const drop = (event: PointerEvent) => {
      if (!held) return;
      held = false;
      if (event.timeStamp - when > 80) flick = 0; // it was set down, not thrown
      box.classList.remove("held");
      wake();
    };
    box.addEventListener("pointerup", drop, { signal });
    box.addEventListener("pointercancel", drop, { signal });
    box.addEventListener("keydown", (event) => {
      const way = { ArrowLeft: 1, ArrowRight: -1 }[event.key];
      if (!way) return;
      event.preventDefault();
      flick = way * 1.4;
      wake();
    }, { signal });
  }
  return () => {
    events.abort();
    seen.disconnect();
    clearTimeout(wait);
    cancelAnimationFrame(frame);
  };
}
