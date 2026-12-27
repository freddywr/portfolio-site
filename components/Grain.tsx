"use client";

import { useEffect } from "react";

const W = 480;
const H = 360;

/**
 * Moving film grain behind everything: random black and white pixels, three frames at 150ms.
 * Drawn in the browser, so there is nothing to download. The three layers are drawn once and
 * CSS switches between them, because swapping one image every 150ms flickers.
 * The bar behind the header has the same grain, from the same corner of the screen, so its edge can't be seen.
 */
export function Grain() {
  useEffect(() => {
    const canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    for (const n of [1, 2, 3]) {
      const frame = ctx.createImageData(W, H);
      for (let i = 0; i < frame.data.length; i += 4) {
        const v = Math.random() < 0.5 ? 0 : 255;
        frame.data[i] = frame.data[i + 1] = frame.data[i + 2] = v;
        frame.data[i + 3] = 255;
      }
      ctx.putImageData(frame, 0, 0);
      const picture = `url(${canvas.toDataURL()})`;
      document.querySelectorAll<HTMLElement>(`.grain i:nth-child(${n})`).forEach((layer) => (layer.style.backgroundImage = picture));
    }
  }, []);

  return (
    <div className="grain" aria-hidden="true">
      <i />
      <i />
      <i />
    </div>
  );
}
