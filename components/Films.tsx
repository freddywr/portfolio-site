"use client";

import { Fragment, useEffect, useRef, type CSSProperties } from "react";
import type { Film } from "@/content/films";
import { filmName, work } from "@/content/work";
import { Details } from "./Details";
import { FilmMedia } from "./FilmMedia";
import { usePlayer, warmUp } from "./Player";
import { startReel } from "./reel";

const holdOf = (film: Film) => film.hold ?? 6;

/** The home page films: full screens that push up over each other. The movement lives in reel.ts. */
export function Films({ films }: { films: Film[] }) {
  const reel = useRef<HTMLElement>(null);
  const moves = useRef<ReturnType<typeof startReel>>(undefined);
  useEffect(() => {
    if (!reel.current) return;
    moves.current = startReel(reel.current, films.map(holdOf));
    return () => moves.current?.stop();
  }, [films]);

  const player = usePlayer();
  /** The film a mouse or finger opened. Closing it shouldn't leave a keyboard outline round the whole screen. */
  const pressed = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    moves.current?.wait(player.open);
    if (player.open) return;
    pressed.current?.blur();
    pressed.current = null;
  }, [player.open]);

  return (
    <section className="reel" aria-roledescription="carousel" aria-label="Featured films" ref={reel}>
      <div className="hud">
        <div className="hud-in invert">
          <Details />
          <button className="hint" type="button" aria-label="Next">
            <svg viewBox="0 0 12 8" aria-hidden="true">
              <path d="M1 1l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="1.4" />
            </svg>
          </button>
          <p className="count sr" aria-live="polite" />
        </div>
        <div className="hud-in">
          <div className="bar" aria-hidden="true">
            {films.map((film) => (
              <i key={film.slug} style={{ "--hold": `${holdOf(film)}s` } as CSSProperties} />
            ))}
          </div>
        </div>
      </div>
      {films.map((film, i) => (
        <Fragment key={film.slug}>
          <div
            className={["film", i === 0 && "on", i === films.length - 1 && "last"].filter(Boolean).join(" ")}
            style={{ "--ratio": film.ratio } as CSSProperties}
            role="group"
            aria-roledescription="slide"
            aria-label={`${i + 1} of ${films.length}`}
            aria-hidden={i > 0 || undefined}
          >
            <FilmMedia film={film} first={i === 0} />
            <div className="titles">
              <h2 className="display client" data-ink>
                {film.client}
              </h2>
              <p className="display title" data-ink>
                {film.title}
              </p>
            </div>
            <i className="scrim-r" aria-hidden="true" />
            <p className="label director">
              <span className="k">Director</span> <span className={film.phoneDirector ? "v wide-only" : "v"}>{film.director}</span>
              {film.phoneDirector && <span className="v phone-only">{film.phoneDirector}</span>}
            </p>
            <OpenButton film={film} first={i === 0} onOpen={(button) => (pressed.current = button)} />
          </div>
          {/* The part of the picture that doesn't fit on the screen gets its own stretch of scroll. */}
          <div className="film-rest" style={{ "--ratio": film.ratio } as CSSProperties} />
        </Fragment>
      ))}
    </section>
  );
}

/** The whole screen opens the film in our player. Only the film on screen can be pressed: reel.ts sees to that. */
function OpenButton({ film, first, onOpen }: { film: Film; first: boolean; onOpen: (pressed: HTMLButtonElement | null) => void }) {
  const player = usePlayer();
  const project = work.find(({ slug }) => slug === film.slug);
  if (!project?.vimeo) return null;
  const shown = { ...project, still: film.still }; // the still that's already on screen, in the film's own shape
  return (
    <button
      className="film-open"
      type="button"
      aria-haspopup="dialog"
      aria-label={`Play ${filmName(project)}`}
      inert={!first}
      onFocus={warmUp}
      onPointerEnter={warmUp}
      onPointerDown={({ pointerType, button }) => pointerType === "mouse" && button === 0 && player.ready(shown, "100vw")} // a finger may be starting a swipe
      onClick={(event) => {
        onOpen(event.detail > 0 ? event.currentTarget : null); // 0 is a key press
        player.play(shown, "100vw");
      }}
    />
  );
}
