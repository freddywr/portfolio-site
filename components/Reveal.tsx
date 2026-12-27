"use client";

import { useEffect } from "react";

/**
 * A scrolling touch for the About cards, as on Fred's old site: rows rise in one after another as a card arrives.
 * The rows are only hidden once this has started, so without it everything is simply there.
 */
export function Reveal() {
  useEffect(() => {
    const cards = [...document.querySelectorAll<HTMLElement>(".about .card")];
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

    const arrivals = new IntersectionObserver(
      (entries) =>
        entries.forEach(({ isIntersecting, target }) => {
          if (!isIntersecting) return;
          target.classList.add("in");
          arrivals.unobserve(target);
        }),
      { rootMargin: "0px 0px -25% 0px" },
    );
    if (!reduced)
      cards.forEach((card) => {
        card.querySelectorAll<HTMLElement>(".rise").forEach((row, i) => (row.style.transitionDelay = `${i * 90}ms`));
        card.classList.add("rv");
        arrivals.observe(card);
      });

    return () => arrivals.disconnect();
  }, []);
  return null;
}
