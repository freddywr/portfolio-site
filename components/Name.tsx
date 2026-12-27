"use client";

import { useEffect, useRef } from "react";
import { site } from "@/content/site";
import { hasMoved, sendTo } from "./fold";

/** Fred's name. On phones "Creative Producer" closes up into the end of it once the page moves, as the menu words do on a computer (Fred, 27 Dec 2026). */
export function Name() {
  const link = useRef<HTMLAnchorElement>(null);
  useEffect(() => (link.current ? foldRole(link.current) : undefined), []);
  return (
    <a className="name" href="#top" data-ink ref={link}>
      <span className="who">{site.name}</span>{" "}
      <span className="role">
        {site.role.split(" ").map((word, i) => [i > 0 && " ", <span key={word}>{word}</span>])}
      </span>
    </a>
  );
}

/** Each word of the role goes to its own letter: the last ones of the name, in the same order. */
function foldRole(link: HTMLElement) {
  const name = link.querySelector(".who")!.firstChild as Text;
  const words = [...link.querySelectorAll<HTMLElement>(".role > span")];
  const events = new AbortController();
  const { signal } = events;

  const fold = () => link.toggleAttribute("data-folded", hasMoved());
  const measure = () => {
    if (!words[0]!.offsetWidth) return; // no room for the role at this width
    const letter = document.createRange();
    words.forEach((word, i) => {
      const at = name.length - words.length + i;
      letter.setStart(name, at);
      letter.setEnd(name, at + 1);
      const { left, width } = letter.getBoundingClientRect();
      sendTo(word, left, width);
    });
  };
  addEventListener("scroll", fold, { passive: true, signal });
  addEventListener("resize", measure, { signal });
  void document.fonts.ready.then(measure);
  measure();
  fold();
  return () => events.abort();
}
