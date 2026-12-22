"use client";

import { useSyncExternalStore } from "react";
import { site } from "@/content/site";
import { Scramble } from "./Scramble";

const format = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", hour: "2-digit", minute: "2-digit" });
const everySecond = (tick: () => void) => {
  const id = setInterval(tick, 1000);
  return () => clearInterval(id);
};

/** The quiet line at the bottom right of the films: UK time, then what Fred is up to. Hidden on phones. */
export function Details() {
  // React only repaints when the minute changes, because the snapshot is the formatted text.
  const time = useSyncExternalStore(everySecond, () => format.format(new Date()), () => "--:--");
  // The temperature goes after the time once a weather source is chosen.
  return (
    <p className="details">
      <span className="clock">UK · {time}</span>
      <a href={site.now.href} target="_blank" rel="noopener" aria-label={`${site.now.text} (opens in a new tab)`}>
        <span className="txt">
          <i className="live" aria-hidden="true" />
          <Scramble text={site.now.text} edge="0px" />
        </span>
        <svg className="arrow" viewBox="0 0 11 10" aria-hidden="true">
          <path d="M1 5h8M5.5 1.5L9 5 5.5 8.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="square" />
        </svg>
      </a>
    </p>
  );
}
