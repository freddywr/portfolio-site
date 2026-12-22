"use client";

import { useEffect, useRef, useState } from "react";
import { onReveal } from "./onReveal";

const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*()_+{}[]|;:<>?~.,";
const glyph = () => GLYPHS[Math.floor(Math.random() * GLYPHS.length)] ?? "";

/**
 * Text that unscrambles from left to right, like the labels on Fred's old site. Three random characters run
 * ahead of the finished ones. Each sits on top of the letter it stands for, so nothing around it moves.
 * It plays every time the text comes into view, scrolling down or back up (Fred, 22 Dec).
 */
export function Scramble({ text, edge }: { text: string; edge?: string }) {
  const [state, setState] = useState<{ done: number; noise: string[] } | null>(null);
  const element = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!element.current || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let timer = 0;
    const step = (done: number) => {
      if (done >= text.length) return setState(null);
      setState({ done, noise: [...text.slice(done, done + 3)].map((letter) => (letter === " " ? " " : glyph())) });
      timer = window.setTimeout(step, 45, done + 1);
    };
    const hide = () => {
      clearTimeout(timer);
      setState({ done: 0, noise: [] });
    };
    const stop = onReveal(element.current, () => step(0), hide, edge);
    return () => {
      stop();
      clearTimeout(timer);
    };
  }, [text, edge]);

  return (
    <span ref={element}>
      {state ? (
        <>
          <span className="sr">{text}</span>
          <span aria-hidden="true">
            {text.slice(0, state.done)}
            {state.noise.map((noise, i) => (
              <span className="noise" key={i}>
                <span>{text[state.done + i]}</span>
                <i>{noise}</i>
              </span>
            ))}
            <span className="unread">{text.slice(state.done + state.noise.length)}</span>
          </span>
        </>
      ) : (
        text
      )}
    </span>
  );
}
