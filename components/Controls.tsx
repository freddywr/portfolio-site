"use client";

import { useEffect, useRef } from "react";
import { menu } from "@/content/site";
import { hasMoved, sendTo } from "./fold";
import { Menu } from "./Menu";
import { ThemeSwitch } from "./ThemeSwitch";

/** The right of the header: the theme button, then four words that merge into the word "Menu" once the page moves. Phones only get "Menu". */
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

/** Each of the four words closes up into one of the four letters of "Menu" (Fred, 27 Dec 2026). They come back at the very top. */
function foldWords(box: HTMLElement) {
  const nav = box.querySelector<HTMLElement>(".links")!;
  const button = box.querySelector<HTMLElement>(".menu-btn")!;
  const letters = [...button.querySelectorAll<HTMLElement>(".letters i")];
  const words = [...nav.children] as HTMLElement[];
  const phone = matchMedia("(max-width: 600px)");
  const events = new AbortController();
  const { signal } = events;

  const fold = () => {
    const folded = phone.matches || hasMoved();
    if (folded === nav.inert && folded !== button.inert) return;
    box.toggleAttribute("data-folded", folded);
    nav.inert = folded;
    button.inert = !folded;
  };
  const measure = () => {
    if (phone.matches) return;
    words.forEach((word, i) => {
      const letter = letters[i]!;
      sendTo(word, button.offsetLeft + letter.offsetLeft, letter.offsetWidth);
    });
    box.style.setProperty("--shift", `${nav.offsetWidth - button.offsetWidth}px`);
  };
  addEventListener("scroll", fold, { passive: true, signal });
  phone.addEventListener("change", fold, { signal });
  addEventListener("resize", measure, { signal });
  void document.fonts.ready.then(measure);
  measure();
  fold();
  return () => events.abort();
}
