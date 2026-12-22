"use client";

import { useEffect, useRef, useState } from "react";

const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*()_+{}[]|;:<>?~.,";
const glyph = () => GLYPHS[Math.floor(Math.random() * GLYPHS.length)] ?? "";

/**
 * Text that unscrambles from left to right, like the labels on Fred's old site. Three random characters run
 * ahead of the finished ones, and the rest is there but invisible, so nothing around it moves.
 * It runs shortly after the page opens or, with `onSight`, when the text scrolls into view. Once only.
 */
export function Scramble({ text, onSight }: { text: string; onSight?: boolean }) {
  const [state, setState] = useState<{ done: number; noise: string } | null>(null);
  const element = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let done = 0;
    let timer = 0;
    const step = () => {
      if (done >= text.length) return setState(null);
      const noise = [...text.slice(done, done + 3)].map((c) => (c === " " ? " " : glyph())).join("");
      setState({ done, noise });
      done++;
      timer = window.setTimeout(step, 45);
    };
    const sight = new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting) return;
      sight.disconnect();
      step();
    });
    if (onSight && element.current) sight.observe(element.current);
    else timer = window.setTimeout(step, 500);
    return () => {
      sight.disconnect();
      clearTimeout(timer);
    };
  }, [text, onSight]);

  return (
    <span ref={element}>
      {state ? (
        <>
          {text.slice(0, state.done)}
          {state.noise}
          <span style={{ opacity: 0 }}>{text.slice(state.done + 3)}</span>
        </>
      ) : (
        text
      )}
    </span>
  );
}
