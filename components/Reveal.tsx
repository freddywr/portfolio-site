"use client";

import { useEffect } from "react";

/**
 * Scrolling touches for the About cards, as on Fred's old site: rows rise in one after another as a card arrives,
 * and Fred's name in the header steps aside while a card is behind it (the cards are see-through).
 * The rows are only hidden once this has started, so without it everything is simply there.
 */
export function Reveal() {
  useEffect(() => {
    const name = document.querySelector<HTMLElement>(".head .name");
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

    let frame = 0;
    const stepAside = () => {
      frame = 0;
      if (!name) return;
      const a = name.getBoundingClientRect();
      const covered = cards.some((card) => {
        const b = card.getBoundingClientRect();
        return b.left < a.right && b.right > a.left && b.top < a.bottom && b.bottom > a.top;
      });
      name.classList.toggle("under", covered);
    };
    const request = () => {
      if (!frame) frame = requestAnimationFrame(stepAside);
    };
    addEventListener("scroll", request, { passive: true });
    addEventListener("resize", request);
    stepAside();
    return () => {
      arrivals.disconnect();
      cancelAnimationFrame(frame);
      removeEventListener("scroll", request);
      removeEventListener("resize", request);
      name?.classList.remove("under");
    };
  }, []);
  return null;
}
