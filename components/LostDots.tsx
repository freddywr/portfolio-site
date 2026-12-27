"use client";

import { useEffect, useRef } from "react";
import { site } from "@/content/site";
import { startLostDots } from "./repel";
import { THEME_CHANGED } from "./ThemeSwitch";

/** Fred's name in dots, which turns into 404 and shies away from the mouse. The drawing lives in repel.ts. */
export function LostDots() {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => (canvas.current ? startLostDots(canvas.current, site.name, THEME_CHANGED) : undefined), []);
  return <canvas className="lost-dots" aria-hidden="true" ref={canvas} />;
}
