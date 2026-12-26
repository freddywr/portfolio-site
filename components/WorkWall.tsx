"use client";

import Image from "next/image";
import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent, type PointerEvent } from "react";
import { types, type FilmType, type Project } from "@/content/work";
import { ClipSources } from "./Clip";
import { usePlayer, warmUp } from "./Player";

export const TILE_SIZES = "(max-width:600px) 100vw, (max-width:1000px) 50vw, 33vw";

/** Every film as a wall of pictures, with a filter above it. A click opens the film in our player, over the page. */
export function WorkWall({ projects }: { projects: Project[] }) {
  const player = usePlayer();
  const resting = useRef(0);
  const wall = useRef<HTMLUListElement>(null);
  /** Where each tile stood before the filter changed. */
  const before = useRef<Map<Element, DOMRect>>(undefined);
  const [type, setType] = useState<FilmType>();
  useEffect(() => (wall.current ? readyClips(wall.current) : undefined), []);
  useLayoutEffect(() => {
    if (wall.current && before.current) moveTiles(wall.current, before.current);
    before.current = undefined;
  }, [type]);

  const shows = (project: Project, wanted = type) => !wanted || project.tags.includes(wanted);
  const pick = (next?: FilmType) => {
    before.current = new Map([...(wall.current?.children ?? [])].filter((tile) => !(tile as HTMLElement).hidden).map((tile) => [tile, tile.getBoundingClientRect()]));
    setType(next);
  };

  return (
    <section className="work" id="work" aria-labelledby="work-title">
      <h2 className="sr" id="work-title">
        Work
      </h2>
      <Filter picked={type} count={(wanted) => projects.filter((project) => shows(project, wanted)).length} onPick={pick} />
      <ul className="wall" ref={wall}>
        {projects.map((project) => (
          <li key={project.slug} hidden={!shows(project)}>
            <Tile
              project={project}
              onRest={(there) => {
                clearTimeout(resting.current);
                if (there) resting.current = window.setTimeout(() => player.ready(project, TILE_SIZES), 120);
              }}
              onPlay={() => {
                clearTimeout(resting.current);
                player.play(project, TILE_SIZES);
              }}
            />
          </li>
        ))}
      </ul>
    </section>
  );
}

/** FILTER +, which opens a row of film types. Closing it brings every film back. */
function Filter({ picked, count, onPick }: { picked?: FilmType; count: (type?: FilmType) => number; onPick: (type?: FilmType) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="filter">
      <button
        className="filter-btn"
        type="button"
        aria-expanded={open}
        aria-controls="filter-list"
        onClick={() => {
          if (open && picked) onPick();
          setOpen(!open);
        }}
      >
        <span data-ink>Filter</span>
        <span className="plus" aria-hidden="true" />
      </button>
      <div className="filter-list" id="filter-list" role="group" aria-label="Show">
        {[undefined, ...types].map((type) => (
          <button type="button" key={type ?? "All"} aria-pressed={picked === type} onClick={() => onPick(type)}>
            {type ?? "All"} <sup>{count(type)}</sup>
          </button>
        ))}
      </div>
    </div>
  );
}

/** Tiles that stay glide to their new place, and new ones fade in. */
function moveTiles(wall: HTMLElement, before: Map<Element, DOMRect>) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  for (const tile of wall.children) {
    if ((tile as HTMLElement).hidden) continue;
    const was = before.get(tile);
    const now = tile.getBoundingClientRect();
    tile.animate(was ? [{ transform: `translate(${was.left - now.left}px, ${was.top - now.top}px)` }, { transform: "none" }] : [{ opacity: 0 }, { opacity: 1 }], {
      duration: 450,
      easing: "cubic-bezier(0.22, 0.61, 0.36, 1)",
    });
  }
}

function Tile({ project, onPlay, onRest }: { project: Project; onPlay: () => void; onRest: (there: boolean) => void }) {
  const inside = (
    <>
      {project.still ? (
        <Image src={project.still} alt="" fill sizes={TILE_SIZES} />
      ) : (
        <span className="miss label">Image missing</span>
      )}
      {project.clip && (
        <video muted loop playsInline preload="none" aria-hidden="true" tabIndex={-1}>
          <ClipSources src={project.clip} />
        </video>
      )}
      <span className="names">
        {project.title && (
          <span className="display film-title" data-ink>
            {project.title}
          </span>
        )}{" "}
        <span className="display brand" data-ink>
          {project.client}
        </span>
      </span>
    </>
  );
  const open = (event: MouseEvent<HTMLElement>) => {
    stopClip(event); // it would carry on behind the player, taking the film's bandwidth
    onPlay();
  };
  const enter = (event: PointerEvent<HTMLElement>) => {
    playClip(event);
    if (project.vimeo && event.pointerType === "mouse" && !saveData()) onRest(true);
  };
  const leave = (event: PointerEvent<HTMLElement>) => {
    stopClip(event);
    onRest(false);
  };
  const hover = { onPointerEnter: enter, onPointerLeave: leave };
  return project.vimeo ? (
    <button className="tile" type="button" aria-haspopup="dialog" onClick={open} onFocus={warmUp} onPointerDown={warmUp} {...hover}>
      {inside}
    </button>
  ) : (
    <div className="tile" {...hover}>
      {inside}
    </div>
  );
}

const saveData = () => (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData ?? false;

/** Clips only download and play for a mouse, and never with reduced motion or data saver on. */
function clipsAllowed() {
  return !saveData() && !matchMedia("(prefers-reduced-motion: reduce)").matches;
}
/** Fetches the opening of each clip as its tile comes near the screen, so it is ready when the mouse arrives. */
function readyClips(wall: HTMLElement) {
  if (!matchMedia("(hover: hover)").matches || !clipsAllowed()) return;
  const near = new IntersectionObserver(
    (tiles) => {
      for (const { isIntersecting, target } of tiles) {
        if (!isIntersecting) continue;
        (target as HTMLVideoElement).preload = "metadata";
        near.unobserve(target);
      }
    },
    { rootMargin: "50% 0px" },
  );
  for (const clip of wall.querySelectorAll("video")) near.observe(clip);
  return () => near.disconnect();
}
function playClip({ currentTarget, pointerType }: PointerEvent<HTMLElement>) {
  if (pointerType !== "mouse" || !clipsAllowed()) return;
  const clip = currentTarget.querySelector("video");
  clip?.play().then(() => clip.classList.add("playing"), () => {});
}
function stopClip({ currentTarget }: MouseEvent<HTMLElement>) {
  const clip = currentTarget.querySelector("video");
  clip?.pause();
  clip?.classList.remove("playing");
}
