"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { site } from "@/content/site";
import { copyText } from "./copyText";
import { alignInk } from "./InkAlign";
import { toTop } from "./pageTop";
import type { Lozenge } from "./pit";

/** How each lozenge below behaves, in the same order (pit.ts). */
const lozenges: Lozenge[] = [
  { hint: "open LinkedIn" },
  { hint: "open Instagram" },
  { hint: "copy my email" },
  { hint: "go to Work" },
  { hint: "open the Index" },
  {}, // the F is only there to play with
  { flies: true },
];
const COPIED = "Email copied";
/** The F of the tab icon, dot by dot. */
const F = ["111111", "111111", "11", "11", "111111", "111111", "11", "11", "11"].flatMap((row, y) => [...row].map((_, x) => [9 + x * 3, 4 + y * 3] as const));

/** The big last line of the page, with links as lozenges that fall around its letters. With reduced motion they stand in rows above it. */
export function Shout({ year }: { year: number }) {
  const title = useRef<HTMLButtonElement>(null);
  const small = useRef<HTMLSpanElement>(null);
  const pit = useRef<HTMLDivElement>(null);
  const [said, setSaid] = useState<string | null>(null);
  const copied = said === COPIED;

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
      (entries) => {
        if (!entries.at(-1)?.isIntersecting) return; // the last one: a busy page gets several at once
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

  // The big line says it for a moment. Its new first letter has to stand on the margin too.
  useLayoutEffect(() => alignInk(title.current!.parentElement!), [copied]);

  /** No mail links anywhere (Fred). If the browser won't copy, the address itself shows. */
  const copy = () => void copyText(site.email).then((done) => setSaid(done ? COPIED : site.email));
  const { linkedin, instagram } = site.links;
  const away = { target: "_blank", rel: "noopener", draggable: false };
  const newTab = <span className="sr"> (opens in a new tab)</span>;

  return (
    <div className="arena">
      <div className="sign">
        <button className={`display big${copied ? " copied" : ""}`} type="button" data-ink onClick={copy} aria-label={`${site.footerLine}: copy ${site.email} to clipboard`} ref={title}>
          {copied ? COPIED : site.footerLine}
        </button>
        <span className="label say" role="status" ref={small}>
          {said ? (
            <span className={copied ? "sr" : undefined}>{said}</span>
          ) : (
            <>
              <span className="year">© {year}</span> {site.name}
              <span className="more"> · {site.role}</span>
            </>
          )}
        </span>
      </div>
      <div className="pit" ref={pit}>
        <a className="loz" href={linkedin} {...away}>
          LinkedIn{newTab}
        </a>
        <a className="loz" href={instagram} {...away}>
          Instagram{newTab}
        </a>
        <button className="loz" type="button" onClick={copy} aria-label={`${site.email}: copy to clipboard`}>
          {site.email}
        </button>
        <a className="loz red" href="#work" draggable={false}>
          Work
        </a>
        <a className="loz" href="#index" draggable={false}>
          Index
        </a>
        <span className="loz even red dotted" aria-hidden="true">
          <svg viewBox="0 0 32 32">
            {F.map(([x, y]) => (
              <circle key={`${x} ${y}`} cx={x} cy={y} r="1.3" />
            ))}
          </svg>
        </span>
        {/* Thrown up by hand (pit.ts). Only the keyboard, or a click where nothing moves, gets as far as onClick. */}
        <button className="loz even solid" type="button" onClick={() => toTop()} aria-label="Back to the top">
          <svg viewBox="0 0 100 100" aria-hidden="true">
            <path d="M50 75V26M32 43.5L50 25.5l18 18" />
          </svg>
        </button>
      </div>
    </div>
  );
}
