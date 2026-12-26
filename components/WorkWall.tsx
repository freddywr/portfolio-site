"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import { vimeoPlayer } from "@/content/vimeo";
import type { Project } from "@/content/work";
import { ClipSources } from "./Clip";

/** Every film as a wall of pictures. A click opens the film in Vimeo's player, over the page. */
export function WorkWall({ projects }: { projects: Project[] }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [playing, setPlaying] = useState<Project | null>(null);
  const close = () => dialog.current?.close();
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
              onPlay={() => {
                setPlaying(project);
                dialog.current?.showModal();
              }}
            />
          </li>
        ))}
      </ul>
      {/* The player is only loaded while it's open, so Vimeo costs nothing until someone presses play. */}
      <dialog
        className="player"
        aria-label={playing ? `${playing.title}, ${playing.client}` : "Film"}
        ref={dialog}
        onClose={() => setPlaying(null)}
        onClick={(event) => event.target === event.currentTarget && close()}
      >
        <button className="menu-close" type="button" aria-label="Close film" onClick={close}>
          <i aria-hidden="true" />
          <i aria-hidden="true" />
        </button>
        {playing?.vimeo && (
          <iframe
            src={vimeoPlayer(playing.vimeo)}
            title={`${playing.title}, ${playing.client}`}
            allow="autoplay; fullscreen; picture-in-picture; encrypted-media"
          />
        )}
      </dialog>
    </section>
  );
}

function Tile({ project, onPlay }: { project: Project; onPlay: () => void }) {
  const inside = (
    <>
      {project.still ? (
        <Image src={project.still} alt="" fill sizes="(max-width:600px) 100vw, (max-width:1000px) 50vw, 33vw" />
      ) : (
        <span className="miss label">Image missing</span>
      )}
      {project.clip && (
        <video muted loop playsInline preload="none" aria-hidden="true" tabIndex={-1}>
          <ClipSources src={project.clip} />
        </video>
      )}
      <span className="names">
        <span className="display film-title" data-ink>
          {project.title}
        </span>{" "}
        <span className="display brand" data-ink>
          {project.client}
        </span>
      </span>
    </>
  );
  const hover = project.clip ? { onPointerEnter: playClip, onPointerLeave: stopClip } : {};
  return project.vimeo ? (
    <button className="tile" type="button" aria-haspopup="dialog" onClick={onPlay} {...hover}>
      {inside}
    </button>
  ) : (
    <div className="tile" {...hover}>
      {inside}
    </div>
  );
}

/** Clips only download and play for a mouse, and never with reduced motion or data saver on. */
function clipsAllowed() {
  const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
  return !saveData && !matchMedia("(prefers-reduced-motion: reduce)").matches;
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
function stopClip({ currentTarget }: PointerEvent<HTMLElement>) {
  const clip = currentTarget.querySelector("video");
  clip?.pause();
  clip?.classList.remove("playing");
}
