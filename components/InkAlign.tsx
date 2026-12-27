"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/**
 * Lines big titles up by their ink, not their boxes. A capital letter starts a few pixels inside its box,
 * so each first letter is drawn off-screen, its first inked column is found, and the title is pulled left
 * by that much. See docs/LESSONS.md. Runs on load and resize; call it for titles that appear later.
 */
export function alignInk(within: ParentNode = document) {
  const ctx = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  if (!ctx) return;
  const { canvas } = ctx;

  const inkOffset = (el: HTMLElement) => {
    const letter = el.textContent?.trim()[0]?.toUpperCase();
    if (!letter) return 0;
    const style = getComputedStyle(el);
    const size = parseFloat(style.fontSize);
    const side = (canvas.width = canvas.height = Math.ceil(size * 2));
    const origin = Math.round(size * 0.5);
    ctx.font = `${style.fontWeight} ${size}px ${style.fontFamily}`;
    ctx.fillText(letter, origin, Math.round(size * 1.4));
    const { data } = ctx.getImageData(0, 0, side, side);
    for (let x = 0; x < side; x++)
      for (let y = 0; y < side; y++) if ((data[(y * side + x) * 4 + 3] ?? 0) > 90) return x - origin;
    return 0;
  };
  within.querySelectorAll<HTMLElement>("[data-ink]").forEach((el) => {
    el.style.marginLeft = `${-inkOffset(el)}px`;
  });
}

export function InkAlign() {
  const path = usePathname();

  useEffect(() => {
    let timer = 0;
    const onResize = () => {
      clearTimeout(timer);
      timer = window.setTimeout(alignInk, 100);
    };
    void document.fonts.ready.then(() => alignInk());
    addEventListener("resize", onResize);
    return () => {
      clearTimeout(timer);
      removeEventListener("resize", onResize);
    };
  }, [path]);

  return null;
}
