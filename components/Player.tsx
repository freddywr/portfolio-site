"use client";

import { createContext, useContext, useMemo, useRef, useState, type ReactNode } from "react";
import { preconnect } from "react-dom";
import { FilmPlayer } from "@/components/FilmPlayer";
import { filmName, work, type Project } from "@/content/work";

/** How wide a film's still shows on the Work wall. */
export const TILE_SIZES = "(max-width:600px) 100vw, (max-width:1000px) 50vw, 33vw";

type Player = {
  open: boolean;
  /** Loads a film, paused and out of sight, so a click only has to press play. */
  ready: (project: Project, sizes: string) => void;
  /**
   * Opens a film over the page. `sizes` is how wide its still already shows on the page, so there's a picture at once.
   * The arrows step through `among`: the whole Work wall, unless told otherwise.
   */
  play: (project: Project, sizes: string, among?: Project[]) => void;
};
type Showing = { project: Project; sizes: string; among: Project[]; /** The arrow the keyboard was on, which stays in hand. */ held?: Way };
/** Back or on by one film. */
export type Way = -1 | 1;

const PlayerContext = createContext<Player>({ open: false, ready: () => {}, play: () => {} });
export const usePlayer = () => useContext(PlayerContext);

/** One film player for the whole page: the home films and the Work wall both open it. */
export function PlayerProvider({ children }: { children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [film, setFilm] = useState<Showing | null>(null);
  const [open, setOpen] = useState(false);
  const player = useMemo<Player>(
    () => ({
      open,
      ready: (project, sizes) => setFilm({ project, sizes, among: work }),
      play: (project, sizes, among = work) => {
        setFilm({ project, sizes, among });
        setOpen(true);
        dialog.current?.showModal();
      },
    }),
    [open],
  );

  /** The films either side of this one, round and round. None if it's the only one. */
  const beside = (way: Way) => {
    const films = film?.among.filter(({ vimeo }) => vimeo) ?? [];
    const next = films[(films.findIndex(({ slug }) => slug === film?.project.slug) + way + films.length) % films.length];
    return films.length > 1 ? next : undefined;
  };
  const step = (way: Way, held: boolean) => {
    const project = beside(way);
    if (film && project) setFilm({ project, sizes: TILE_SIZES, among: film.among, held: held ? way : undefined });
  };

  return (
    <PlayerContext value={player}>
      {children}
      {/* Empty until someone points at a film or opens one, so Vimeo costs nothing on page load. */}
      <dialog
        className="player"
        aria-label={film ? filmName(film.project) : "Film"}
        ref={dialog}
        onClose={() => {
          setOpen(false);
          setFilm(null);
        }}
      >
        {/* This is what goes full screen, so it stays that way from one film to the next. */}
        <div className="theatre">
          {film?.project.vimeo && (
            <FilmPlayer
              key={film.project.slug}
              project={film.project}
              link={film.project.vimeo}
              tileSizes={film.sizes}
              open={open}
              beside={{ [-1]: beside(-1), 1: beside(1) }}
              held={film.held}
              onStep={step}
              onClose={() => dialog.current?.close()}
            />
          )}
        </div>
      </dialog>
    </PlayerContext>
  );
}

/** Opens the line to Vimeo as soon as a finger lands or the Tab key arrives, so opening the film has less to wait for. */
export function warmUp() {
  for (const host of ["player.vimeo.com", "f.vimeocdn.com", "i.vimeocdn.com"]) preconnect(`https://${host}`);
}
