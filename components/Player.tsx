"use client";

import { createContext, useContext, useMemo, useRef, useState, type ReactNode } from "react";
import { preconnect } from "react-dom";
import { FilmPlayer } from "@/components/FilmPlayer";
import { filmName, type Project } from "@/content/work";

type Player = {
  open: boolean;
  /** Loads a film, paused and out of sight, so a click only has to press play. */
  ready: (project: Project, sizes: string) => void;
  /** Opens a film over the page. `sizes` is how wide its still already shows on the page, so there's a picture at once. */
  play: (project: Project, sizes: string) => void;
};

const PlayerContext = createContext<Player>({ open: false, ready: () => {}, play: () => {} });
export const usePlayer = () => useContext(PlayerContext);

/** One film player for the whole page: the home films and the Work wall both open it. */
export function PlayerProvider({ children }: { children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [film, setFilm] = useState<{ project: Project; sizes: string } | null>(null);
  const [open, setOpen] = useState(false);
  const player = useMemo<Player>(
    () => ({
      open,
      ready: (project, sizes) => setFilm({ project, sizes }),
      play: (project, sizes) => {
        setFilm({ project, sizes });
        setOpen(true);
        dialog.current?.showModal();
      },
    }),
    [open],
  );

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
        {film?.project.vimeo && (
          <FilmPlayer key={film.project.slug} project={film.project} link={film.project.vimeo} tileSizes={film.sizes} open={open} onClose={() => dialog.current?.close()} />
        )}
      </dialog>
    </PlayerContext>
  );
}

/** Opens the line to Vimeo as soon as a finger lands or the Tab key arrives, so opening the film has less to wait for. */
export function warmUp() {
  for (const host of ["player.vimeo.com", "f.vimeocdn.com", "i.vimeocdn.com"]) preconnect(`https://${host}`);
}
