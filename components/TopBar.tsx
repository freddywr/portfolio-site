"use client";

import { useEffect, useRef } from "react";

/**
 * The bar behind the header (Fred, 27 Dec 2026). See-through over the films. As the last one starts to leave it turns solid, in the
 * page's own colour and with the same grain (Grain.tsx fills it in), so titles and pictures pass behind it instead of through the header.
 */
export function TopBar() {
  const bar = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const events = new AbortController();
    const { signal } = events;
    const check = () => {
      const film = document.querySelector(".film.last"); // none on the page that isn't found, where the header scrolls away
      bar.current!.toggleAttribute("data-solid", film !== null && film.getBoundingClientRect().top < -40);
    };
    addEventListener("scroll", check, { passive: true, signal });
    addEventListener("resize", check, { signal });
    check();
    return () => events.abort();
  }, []);
  return (
    <div className="top-bar" aria-hidden="true" ref={bar}>
      <div className="grain">
        <i />
        <i />
        <i />
      </div>
    </div>
  );
}
