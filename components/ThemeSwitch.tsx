"use client";

import { useSyncExternalStore } from "react";

export const THEME_CHANGED = "themechange";
const isLight = () => document.documentElement.dataset.theme === "light";

function subscribe(onChange: () => void) {
  addEventListener(THEME_CHANGED, onChange);
  return () => removeEventListener(THEME_CHANGED, onChange);
}

function toggle() {
  const light = !isLight();
  if (light) document.documentElement.dataset.theme = "light";
  else delete document.documentElement.dataset.theme;
  try {
    localStorage.setItem("theme", light ? "light" : "dark");
  } catch {
    // Private browsing can refuse storage. The switch still works, it just isn't remembered.
  }
  dispatchEvent(new Event(THEME_CHANGED));
}

/** Light / dark: a ring, half filled, that turns half way round. Remembered on this device; app/layout.tsx restores it before the first paint. */
export function ThemeSwitch() {
  const light = useSyncExternalStore(subscribe, isLight, () => false);
  return (
    <button className="theme-btn" type="button" role="switch" aria-checked={light} aria-label="Light mode" onClick={toggle}>
      <span className="theme-disc" aria-hidden="true" />
    </button>
  );
}
