"use client";

import { useEffect, useState } from "react";

const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*()_+{}[]|;:<>?~.,";
const glyph = () => GLYPHS[Math.floor(Math.random() * GLYPHS.length)] ?? "";

/**
 * Text that unscrambles from left to right, like the labels on Fred's old site. Three random characters run
 * ahead of the finished ones, and the rest is there but invisible, so nothing around it moves.
 */
export function Scramble({ text }: { text: string }) {
  const [state, setState] = useState<{ done: number; noise: string } | null>(null);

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
    timer = window.setTimeout(step, 500);
    return () => clearTimeout(timer);
  }, [text]);

  if (!state) return text;
  return (
    <>
      {text.slice(0, state.done)}
      {state.noise}
      <span style={{ opacity: 0 }}>{text.slice(state.done + 3)}</span>
    </>
  );
}
