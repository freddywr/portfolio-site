"use client";

import { useEffect, useId, useRef, useState } from "react";

const BEVEL = 14; // how far in from the rim the glass curves, in px
const BEND = 20; // how far the picture is pulled at the very rim, in px

/**
 * A liquid glass bubble (Fred, 22 Dec: only for the messages over his headshot).
 * The rim bends the picture behind it like a lens. Only Chrome and Edge can bend what's behind an element,
 * so Safari and Firefox keep the frosted version in the CSS (WebKit bug 245510).
 */
export function Glass({ className = "", children }: { className?: string; children: React.ReactNode }) {
  const id = `lens-${useId().replace(/[^\w-]/g, "")}`;
  const bubble = useRef<HTMLSpanElement>(null);
  const [lens, setLens] = useState<{ map: string; width: number; height: number } | null>(null);

  useEffect(() => {
    // Safari accepts the CSS but draws nothing, so it can't be asked. This property only exists in Chromium.
    if (!bubble.current || !("userAgentData" in navigator)) return;
    const box = bubble.current;
    const measure = new ResizeObserver(() => {
      const { offsetWidth: width, offsetHeight: height } = box;
      setLens({ map: lensMap(width, height, parseFloat(getComputedStyle(box).borderTopLeftRadius)), width, height });
    });
    measure.observe(box);
    return () => measure.disconnect();
  }, []);

  return (
    <span ref={bubble} className={`glass ${lens ? "lens" : ""} ${className}`} style={{ "--lens": `url(#${id})` } as React.CSSProperties}>
      {lens && (
        <svg aria-hidden="true" width="0" height="0">
          <filter id={id} x="0" y="0" width={lens.width} height={lens.height} filterUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
            <feImage href={lens.map} x="0" y="0" width={lens.width} height={lens.height} result="map" preserveAspectRatio="none" />
            <feDisplacementMap in="SourceGraphic" in2="map" scale={BEND * 2} xChannelSelector="R" yChannelSelector="G" />
          </filter>
        </svg>
      )}
      {children}
    </span>
  );
}

/** A picture whose red and green say how far to pull each point sideways and down: grey is still, and it grows towards the rim. */
function lensMap(width: number, height: number, radius: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d")!;
  const image = context.createImageData(width, height);
  const r = Math.min(radius, width / 2, height / 2);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      // Distance to the rim of the bubble, and which way the rim faces from here.
      const px = x + 0.5 - width / 2;
      const py = y + 0.5 - height / 2;
      const cx = Math.abs(px) - (width / 2 - r);
      const cy = Math.abs(py) - (height / 2 - r);
      const corner = Math.hypot(Math.max(cx, 0), Math.max(cy, 0));
      const depth = r - corner - Math.min(Math.max(cx, cy), 0);
      const facesX = corner ? (Math.max(cx, 0) / corner) * Math.sign(px) : cx > cy ? Math.sign(px) : 0;
      const facesY = corner ? (Math.max(cy, 0) / corner) * Math.sign(py) : cy >= cx ? Math.sign(py) : 0;
      const pull = Math.max(0, 1 - Math.max(depth, 0) / BEVEL) ** 2;
      const at = (y * width + x) * 4;
      image.data[at] = 127.5 - 127.5 * facesX * pull;
      image.data[at + 1] = 127.5 - 127.5 * facesY * pull;
      image.data[at + 2] = 128;
      image.data[at + 3] = 255;
    }
  }
  context.putImageData(image, 0, 0);
  return canvas.toDataURL();
}
