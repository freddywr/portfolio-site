"use client";

import { useEffect, useRef } from "react";
import { site } from "@/content/site";
import { Board, layOut, loadWorld } from "./lamps";
import { followMagnet } from "./magnet";
import { Stir } from "./stir";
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
            <svg className="ping" viewBox="-17 -17 34 34" aria-hidden="true">
              <circle className="pulse" r="17" />
              <circle r="5" />
            </svg>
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
            <canvas className="clock" role="img" aria-label="The time in the UK" />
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
  const pin = strip.querySelector<SVGSVGElement>(".ping")!;
  const [field, map, mark, clock] = [".field", ".map", ".mark", ".clock"].map((name) => new Board(find<HTMLCanvasElement>(name))) as [Board, Board, Board, Board];
  const phone = matchMedia("(max-width: 600px)");
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const events = new AbortController();
  const { signal } = events;
  let world: Awaited<ReturnType<typeof loadWorld>> | undefined;
  let drawnAt = ""; // the width and sharpness of the screen it was last drawn for
  let onScreen = false;
  let movedAt = 0; // when the page last scrolled
  let timer = 0;
  let stir: Stir | undefined; // the lamps making way for the mouse or a finger

  const tick = () => {
    if (!world || !clock.cols || !onScreen || phone.matches) return; // it can come on screen before its part is drawn
    const time = format.format(new Date());
    clock.drawTime(time);
    stir?.refresh(clock);
    clock.canvas.setAttribute("aria-label", `The time in the UK, ${time.slice(0, 5)}`);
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
  /** Each part of the picture is drawn on its own, so the first drawing can be spread over several frames. */
  const parts = (land: NonNullable<typeof world>) => {
    drawnAt = screen();
    stir?.stop();
    stir = undefined;
    snap();
    const { p, cols, rows, all, past } = layOut(grid, phone.matches);
    return [
      () => {
        field.size(all, rows + past * 2, p);
        field.drawField(phone.matches);
      },
      () => {
        map.size(cols[0]!, rows, p);
        const home = map.drawMap(land, phone.matches);
        Object.assign(pin.style, { left: `${home.x}px`, top: `${home.y}px` });
        pin.style.setProperty("--dot", `${phone.matches ? 5 : Math.max(3, p)}px`);
      },
      () => {
        mark.size(cols[1]!, rows, p);
        mark.drawMark(phone.matches);
      },
      () => {
        clock.size(cols[2] ?? 0, rows, p);
        tick();
        const pictures = [map, mark, clock].map((board, i) => ({ board, row: past, col: cols.slice(0, i).reduce((sum, n) => sum + n, 0) }));
        if (!still.matches) stir = new Stir(strip, field, pictures.slice(0, cols.length), pin, phone.matches ? 60 : 100);
      },
    ];
  };
  const paint = () => {
    if (world) parts(world).forEach((draw) => draw());
  };
  /**
   * The strip comes near while the films above are still gliding, and drawing it all at once made that glide stutter.
   * So it draws one part a frame, and waits for the page to stand still, unless it is on the screen already.
   */
  const paintGently = async () => {
    const pause = async () => {
      do await new Promise<void>((next) => requestAnimationFrame(() => setTimeout(next)));
      while (!onScreen && performance.now() - movedAt < 120);
    };
    await pause();
    if (!world || signal.aborted) return;
    for (const draw of parts(world)) {
      draw();
      await pause();
      if (signal.aborted) return;
    }
    if (screen() !== drawnAt) paint(); // the window changed size in the meantime
  };

  const near = new IntersectionObserver(
    (entries) => {
      if (!entries.at(-1)?.isIntersecting) return; // the last one: a busy page gets several at once
      near.disconnect();
      const [figures] = getComputedStyle(clock.canvas).fontFamily.split(","); // without the stand-in fonts: a missing one would count as a failure
      void Promise.all([loadWorld("/strip/world.png"), document.fonts.load(`44px ${figures}`)]).then(([loaded]) => {
        if (signal.aborted) return;
        world = loaded;
        return paintGently().then(() => (strip.dataset.lit = ""));
      });
    },
    { rootMargin: "150% 0px" },
  );
  near.observe(strip);
  // The clock rests while nobody can see it.
  const seen = new IntersectionObserver((entries) => {
    onScreen = entries.at(-1)?.isIntersecting ?? false;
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
  addEventListener("scroll", () => (movedAt = performance.now()), { passive: true, signal });

  followMagnet(signal, (x, y) => (onScreen ? stir?.follow(x, y) : stir?.letGo()), () => stir?.letGo());

  return () => {
    events.abort();
    stir?.stop();
    near.disconnect();
    seen.disconnect();
    clearTimeout(timer);
    clearTimeout(resized);
  };
}
