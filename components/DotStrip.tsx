"use client";

import { useEffect, useRef } from "react";
import { site } from "@/content/site";
import { Board, layOut, loadWorld } from "./lamps";
import { THEME_CHANGED } from "./ThemeSwitch";

const format = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", hour: "2-digit", minute: "2-digit", second: "2-digit" });

/** The strip under the films: where Fred is, who Fred is with, and the time there. The drawing lives in lamps.ts. */
export function DotStrip() {
  const strip = useRef<HTMLElement>(null);
  useEffect(() => (strip.current ? drawStrip(strip.current) : undefined), []);
  const { place, making, time } = site.strip;

  return (
    <section className="here" id="here" aria-label="Where Fred is" ref={strip}>
      <div className="grid">
        <canvas className="field" aria-hidden="true" />
        <div className="cell">
          <div className="art">
            <canvas className="map" role="img" aria-label="Map showing the UK" />
            <i className="ping" aria-hidden="true" />
          </div>
          <p className="cap">{place}</p>
        </div>
        <div className="cell">
          <a className="art" href={site.storm} target="_blank" rel="noopener" aria-label="Storm + Shelter (opens in a new tab)">
            <canvas className="mark" />
          </a>
          <p className="cap">{making}</p>
        </div>
        <div className="cell">
          <div className="art">
            <canvas className="clock" role="img" aria-label="The time in London" />
          </div>
          <p className="cap">{time}</p>
        </div>
      </div>
    </section>
  );
}

/** Draws everything as the strip comes near the screen, and again for a new width or new colours. Returns a way to stop. */
function drawStrip(strip: HTMLElement) {
  const find = <T extends HTMLElement>(name: string) => strip.querySelector<T>(name)!;
  const grid = find(".grid");
  const pin = find(".ping");
  const [field, map, mark, clock] = [".field", ".map", ".mark", ".clock"].map((name) => new Board(find<HTMLCanvasElement>(name))) as [Board, Board, Board, Board];
  const phone = matchMedia("(max-width: 600px)");
  const events = new AbortController();
  const { signal } = events;
  let world: Awaited<ReturnType<typeof loadWorld>> | undefined;
  let drawnAt = ""; // the width and sharpness of the screen it was last drawn for
  let onScreen = false;
  let timer = 0;

  const tick = () => {
    if (!world || !onScreen || phone.matches) return;
    const time = format.format(new Date());
    clock.drawTime(time);
    clock.canvas.setAttribute("aria-label", `The time in London, ${time.slice(0, 5)}`);
  };
  /** On the second, not somewhere inside it. */
  const beat = () => {
    tick();
    timer = window.setTimeout(beat, 1005 - (Date.now() % 1000));
  };

  /** The page above can end part way through a pixel, which would blur every lamp. */
  const snap = () => {
    strip.style.removeProperty("--snap");
    const top = (grid.getBoundingClientRect().top + scrollY) * devicePixelRatio;
    strip.style.setProperty("--snap", `${(Math.round(top) - top) / devicePixelRatio}px`);
  };
  const screen = () => `${strip.clientWidth} ${devicePixelRatio}`;
  const paint = () => {
    if (!world) return;
    drawnAt = screen();
    snap();
    const { p, cols, rows, all, past } = layOut(grid, phone.matches);
    field.size(all, rows + past * 2, p);
    [map, mark, clock].forEach((board, i) => board.size(cols[i] ?? 0, rows, p));
    field.drawField();
    const london = map.drawMap(world, phone.matches);
    Object.assign(pin.style, { left: `${london.x}px`, top: `${london.y}px` });
    pin.style.setProperty("--lamp", `${Math.max(3, p)}px`);
    mark.drawMark(phone.matches);
    tick();
  };

  const near = new IntersectionObserver(
    ([entry]) => {
      if (!entry?.isIntersecting) return;
      near.disconnect();
      const [figures] = getComputedStyle(clock.canvas).fontFamily.split(","); // without the stand-in fonts: a missing one would count as a failure
      void Promise.all([loadWorld("/strip/world.png"), document.fonts.load(`44px ${figures}`)]).then(([loaded]) => {
        if (signal.aborted) return;
        world = loaded;
        paint();
        strip.dataset.lit = "";
      });
    },
    { rootMargin: "150% 0px" },
  );
  near.observe(strip);
  // The clock rests while nobody can see it.
  const seen = new IntersectionObserver(([entry]) => {
    onScreen = entry?.isIntersecting ?? false;
    clearTimeout(timer);
    if (onScreen) beat();
  });
  seen.observe(strip);
  let resized = 0;
  addEventListener(
    "resize",
    () => {
      clearTimeout(resized);
      resized = window.setTimeout(() => (screen() === drawnAt ? snap() : paint()), 100);
    },
    { signal },
  );
  addEventListener(THEME_CHANGED, paint, { signal });

  return () => {
    events.abort();
    near.disconnect();
    seen.disconnect();
    clearTimeout(timer);
    clearTimeout(resized);
  };
}
