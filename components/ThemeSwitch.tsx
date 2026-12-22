"use client";

import { useSyncExternalStore } from "react";

const CHANGED = "themechange";
const isLight = () => document.documentElement.dataset.theme === "light";

function subscribe(onChange: () => void) {
  addEventListener(CHANGED, onChange);
  return () => removeEventListener(CHANGED, onChange);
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
  dispatchEvent(new Event(CHANGED));
}

/** Light / dark. Remembered on this device; app/layout.tsx restores it before the first paint. */
export function ThemeSwitch() {
  const light = useSyncExternalStore(subscribe, isLight, () => false);
  return (
    <button className="theme-btn" type="button" role="switch" aria-checked={light} aria-label="Light mode" onClick={toggle}>
      <span className="theme-switch" aria-hidden="true">
        <span className="knob">
          <svg className="moon" viewBox="0 0 16 16">
            <path d="M10.5 2.2A6 6 0 1 0 13.8 11 5 5 0 0 1 10.5 2.2z" fill="currentColor" />
          </svg>
          <svg className="sun" viewBox="0 0 16 16">
            <circle cx="8" cy="8" r="3" fill="none" stroke="currentColor" strokeWidth="1.6" />
            <path
              d="M8 1v2M8 13v2M1 8h2M13 8h2M3 3l1.4 1.4M11.6 11.6L13 13M3 13l1.4-1.4M11.6 4.4L13 3"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="square"
            />
          </svg>
        </span>
      </span>
    </button>
  );
}
