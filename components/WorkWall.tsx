"use client";

import Image from "next/image";
import { useEffect, useRef, type MouseEvent, type PointerEvent } from "react";
import type { Project } from "@/content/work";
import { ClipSources } from "./Clip";
import { usePlayer, warmUp } from "./Player";

const TILE_SIZES = "(max-width:600px) 100vw, (max-width:1000px) 50vw, 33vw";

/** Every film as a wall of pictures. A click opens the film in our player, over the page. */
export function WorkWall({ projects }: { projects: Project[] }) {
  const player = usePlayer();
  const resting = useRef(0);
  const wall = useRef<HTMLUListElement>(null);
  useEffect(() => (wall.current ? readyClips(wall.current) : undefined), []);

  return (
    <section className="work" id="work" aria-labelledby="work-title">
      <h2 className="sr" id="work-title">
        Work
      </h2>
      <ul className="wall" ref={wall}>
        {projects.map((project) => (
          <li key={project.slug}>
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
