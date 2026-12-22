"use client";

import { useEffect, useRef } from "react";

const W = 480;
const H = 360;

/**
 * Moving film grain behind everything: random black and white pixels, three frames at 150ms.
 * Drawn in the browser, so there is nothing to download. The three layers are drawn once and
 * CSS switches between them, because swapping one image every 150ms flickers.
 */
export function Grain() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d");
    if (!ctx || !ref.current) return;
    for (const layer of ref.current.children) {
      const frame = ctx.createImageData(W, H);
      for (let i = 0; i < frame.data.length; i += 4) {
        const v = Math.random() < 0.5 ? 0 : 255;
        frame.data[i] = frame.data[i + 1] = frame.data[i + 2] = v;
        frame.data[i + 3] = 255;
      }
      ctx.putImageData(frame, 0, 0);
      (layer as HTMLElement).style.backgroundImage = `url(${canvas.toDataURL()})`;
    }
  }, []);

  return (
    <div className="grain" aria-hidden="true" ref={ref}>
      <i />
      <i />
      <i />
    </div>
  );
}
