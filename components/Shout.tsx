"use client";

import { useEffect, useRef, useState } from "react";
import { site } from "@/content/site";
import { toTop } from "./pageTop";
import type { Lozenge } from "./pit";

/** How each lozenge below behaves, in the same order (pit.ts). */
const lozenges: Lozenge[] = [
  { hint: "open LinkedIn" },
  { hint: "open Instagram" },
  { hint: "copy my email" },
  { hint: "open my CV" },
  { hint: "go to Work" },
  { hint: "open the Index" },
  {}, // the star is only there to play with
  { once: true, flies: true },
];

/** The big last line of the page, with links as lozenges that fall around its letters. With reduced motion they stand in rows above it. */
export function Shout({ year }: { year: number }) {
  const title = useRef<HTMLButtonElement>(null);
  const small = useRef<HTMLSpanElement>(null);
  const pit = useRef<HTMLDivElement>(null);
  const [said, setSaid] = useState<string | null>(null);

  useEffect(() => {
    if (!said) return;
    const timer = setTimeout(setSaid, said === site.email ? 8000 : 2600, null); // the address itself stays longer, so it can be read
    return () => clearTimeout(timer);
  }, [said]);

  useEffect(() => {
    if (!pit.current || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let stop: (() => void) | undefined;
    let gone = false;
    const near = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        near.disconnect();
        void Promise.all([import("./pit"), document.fonts.ready]).then(([{ startPit }]) => {
          if (gone || !pit.current || !title.current || !small.current) return;
          stop = startPit({ box: pit.current, title: title.current, small: small.current, lozenges, say: setSaid });
        });
      },
      { rootMargin: "150% 0px" },
    );
    near.observe(pit.current);
    return () => {
      gone = true;
      near.disconnect();
      stop?.();
    };
  }, []);

  /** No mail links anywhere (Fred). If the browser won't copy, the address itself shows. */
  const copy = () => void navigator.clipboard.writeText(site.email).then(() => setSaid("Email copied"), () => setSaid(site.email));
  const { linkedin, instagram, cv } = site.links;
  const away = { target: "_blank", rel: "noopener", draggable: false };
  const newTab = <span className="sr"> (opens in a new tab)</span>;

  return (
    <div className="arena">
      <div className="sign">
        <button className="display big" type="button" data-ink onClick={copy} aria-label={`${site.footerLine}: copy ${site.email} to clipboard`} ref={title}>
          {site.footerLine}
        </button>
        <span className="label say" role="status" ref={small}>
          {said ?? (
            <>
              © {year} {site.name}
              <span className="more"> · {site.role}</span>
            </>
          )}
        </span>
      </div>
      <div className="pit" ref={pit}>
        <a className="loz" href={linkedin} {...away}>
          LinkedIn{newTab}
        </a>
        <a className="loz sq" href={instagram} {...away}>
          Instagram{newTab}
        </a>
        <button className="loz" type="button" onClick={copy} aria-label={`${site.email}: copy to clipboard`}>
          {site.email}
        </button>
        <a className="loz" href={cv} {...away}>
          Download CV{newTab}
        </a>
        <a className="loz sq red" href="#work" draggable={false}>
          Work
        </a>
        <a className="loz sq" href="#index" draggable={false}>
          Index
        </a>
        <span className="loz disk solid" aria-hidden="true">
          <svg viewBox="0 0 100 100">
            <path d="M50 50L58.5 26M50 50L75.5 48.5M50 50L59.5 73.5M50 50L30.5 66.5M50 50L28.5 36.5" />
          </svg>
        </span>
        <button className="loz disk solid" type="button" onClick={() => toTop()} aria-label="Back to the top">
          <svg viewBox="0 0 100 100" aria-hidden="true">
            <path d="M50 75V26M32 43.5L50 25.5l18 18" />
          </svg>
        </button>
      </div>
    </div>
  );
}
