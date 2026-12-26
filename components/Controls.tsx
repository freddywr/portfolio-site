"use client";

import { useEffect, useRef } from "react";
import { menu } from "@/content/site";
import { Menu } from "./Menu";
import { ThemeSwitch } from "./ThemeSwitch";

/** The right of the header: the theme button, then four words that fold into the menu icon once the page moves. Phones only get the icon. */
export function Controls() {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => (box.current ? foldWords(box.current) : undefined), []);
  return (
    <div className="controls" ref={box}>
      <ThemeSwitch />
      <nav className="links" aria-label="Main">
        {menu.map(({ label, href }) => (
          <a className="head-link" href={href} key={label}>
            {label}
          </a>
        ))}
      </nav>
      <Menu />
    </div>
  );
}

/** Each word flies to the icon and flattens into one of its lines (Work and Contact the thick ones). They come back at the very top. */
function foldWords(box: HTMLElement) {
  const nav = box.querySelector<HTMLElement>(".links")!;
  const icon = box.querySelector<HTMLElement>(".menu-btn")!;
  const words = [...nav.children] as HTMLElement[];
  const phone = matchMedia("(max-width: 600px)");
  const events = new AbortController();
  const { signal } = events;

  const fold = () => {
    const folded = phone.matches || scrollY > 40;
    if (folded === nav.inert && folded !== icon.inert) return;
    box.toggleAttribute("data-folded", folded);
    nav.inert = folded;
    icon.inert = !folded;
  };
  /** How far each word has to travel. offsetLeft ignores transforms, so this is safe at any moment. */
  const measure = () => {
    if (phone.matches) return;
    const end = nav.offsetWidth;
    words.forEach((word, i) => {
      word.style.setProperty("--dx", `${end - 16 - (word.offsetLeft - nav.offsetLeft + word.offsetWidth / 2)}px`);
      word.style.setProperty("--dy", `${i === 0 ? -11.5 : i === words.length - 1 ? 11.5 : 0}px`);
      word.style.setProperty("--sx", String(32 / word.offsetWidth));
    });
    box.style.setProperty("--shift", `${end - 32}px`);
  };
  addEventListener("scroll", fold, { passive: true, signal });
  phone.addEventListener("change", fold, { signal });
  addEventListener("resize", measure, { signal });
  void document.fonts.ready.then(measure);
  measure();
  fold();
  return () => events.abort();
}
