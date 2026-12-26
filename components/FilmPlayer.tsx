"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { alignInk } from "@/components/InkAlign";
import { PlayerIcon } from "@/components/PlayerIcons";
import { useVimeo } from "@/components/useVimeo";
import { site } from "@/content/site";
import { vimeoPlayer } from "@/content/vimeo";
import { filmName, type Project } from "@/content/work";

type Props = { project: Project; link: string; tileSizes: string; open: boolean; onClose: () => void };

/** Our own player. Vimeo only streams the picture and sound: every control you see is ours. */
export function FilmPlayer({ project, link, tileSizes, open, onClose }: Props) {
  const { frame, film, send, toggle, mute, seekTo } = useVimeo(open);
  const { stage, full, idle, wake, toggleFull } = useFullScreen(() => send("requestFullscreen"));
  const asleep = useRef(false);

  useEffect(() => {
    if (!open) return;
    // Focus goes to the player, not to a button: iPhones draw a box around a button focused from code.
    stage.current?.focus({ preventScroll: true });
    alignInk();
  }, [open, stage]);

  const onKeyDown = (event: KeyboardEvent) => {
    wake();
    if (event.key === " " && event.target === event.currentTarget) {
      event.preventDefault();
      toggle();
      return;
    }
    const onSlider = event.target instanceof HTMLInputElement;
    if (!film.ready || onSlider || (event.key !== "ArrowLeft" && event.key !== "ArrowRight")) return;
    event.preventDefault();
    seekTo(film.seconds + (event.key === "ArrowRight" ? 5 : -5));
  };

  const { title, client, still } = project;
  /** Before the first press on browsers that won't start a film by themselves (iPhones often won't), and again at the end. */
  const inviting = film.ready && !film.playing && !film.started;
  const loading = !film.failed && (!film.ready || film.waiting);
  const hidden = full && idle && film.playing;
  return (
    <div className={`stage${full ? " full" : ""}${hidden ? " idle" : ""}`} ref={stage} tabIndex={-1} onKeyDown={onKeyDown} onPointerMove={wake}>
      <p className="film-name display">
        <span data-ink>{client}</span> {title && <span className="film-name-title" data-ink>{title}</span>}
      </p>
      <button className="menu-close" type="button" aria-label="Close film" onClick={onClose}>
        <i aria-hidden="true" />
        <i aria-hidden="true" />
      </button>

      <div className="screen" style={{ "--shape": project.shape } as CSSProperties}>
        <iframe
          ref={frame}
          src={vimeoPlayer(link)}
          title={filmName(project)}
          tabIndex={-1}
          allow="autoplay; fullscreen; picture-in-picture; encrypted-media"
        />
        {/* The still covers Vimeo until the film moves, and again at the end, so Vimeo's own screens never show.
            The tile's small copy is already downloaded, so there's a picture at once; the sharp one lands on top. */}
        {still && open && (
          <div className={`poster${film.started ? " gone" : ""}`} aria-hidden="true">
            <Image src={still} alt="" fill sizes={tileSizes} loading="eager" />
            <Image src={still} alt="" fill sizes="100vw" loading="eager" />
          </div>
        )}
        {/* Takes the clicks, so nothing of Vimeo's can be pressed. The Play button does the same for the keyboard. */}
        <div
          className="glasspane"
          aria-hidden="true"
          onPointerDown={() => {
            asleep.current = hidden;
            wake();
          }}
          onClick={() => !asleep.current && toggle()}
        >
          <span className={`big-play${inviting ? " on" : ""}`}>
            <PlayerIcon name="play" />
          </span>
        </div>
      </div>

      {film.failed ? (
        <p className="controls-row failed label">
          The film didn&rsquo;t load{" "}
          <a className="link" href={link} target="_blank" rel="noreferrer">
            Watch on Vimeo
          </a>
        </p>
      ) : (
        <div className="controls-row label" role="group" aria-label="Film controls">
          <button className={`icon c-play${loading ? " loading" : ""}`} type="button" aria-label={loading ? "Loading" : film.playing ? "Pause" : "Play"} onClick={toggle}>
            <PlayerIcon name={film.playing ? "pause" : "play"} />
          </button>
          <span className="c-now">{clock(film.seconds)}</span>
          <div className="seek">
            <i className="seek-line" aria-hidden="true">
              <i style={{ transform: `scaleX(${film.duration ? film.seconds / film.duration : 0})` }} />
            </i>
            <input
              type="range"
              aria-label="Position in the film"
              aria-valuetext={`${clock(film.seconds)} of ${clock(film.duration)}`}
              min={0}
              max={film.duration || 1}
              step="any"
              value={film.seconds}
              disabled={!film.duration}
              onChange={(event) => seekTo(event.target.valueAsNumber)}
              onKeyDown={(event) => {
                const step = { ArrowLeft: -5, ArrowDown: -5, ArrowRight: 5, ArrowUp: 5 }[event.key];
                if (!step) return;
                event.preventDefault();
                seekTo(film.seconds + step);
              }}
            />
          </div>
          <span className="c-end">{clock(film.duration)}</span>
          <button className="icon c-sound" type="button" aria-label={film.muted ? "Unmute" : "Mute"} onClick={mute}>
            <PlayerIcon name={film.muted ? "muted" : "sound"} />
          </button>
          <button className="icon c-full" type="button" aria-label={full ? "Exit full screen" : "Full screen"} onClick={toggleFull}>
            <PlayerIcon name={full ? "small" : "full"} />
          </button>
        </div>
      )}
      <div className="creds">
        {project.director && (
          <p>
            <span className="k">Director</span> {project.director}
          </p>
        )}
        <p>
          <span className="k">{project.role}</span> {site.name}
        </p>
      </div>
    </div>
  );
}

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;

/** Full screen with our controls, which slip away when the mouse rests. iPhones can't do that, so there Vimeo opens the phone's own player. */
function useFullScreen(fallback: () => void) {
  const stage = useRef<HTMLDivElement>(null);
  const timer = useRef(0);
  const [full, setFull] = useState(false);
  const [idle, setIdle] = useState(false);

  const wake = useCallback(() => {
    setIdle(false);
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setIdle(true), 2500);
  }, []);

  useEffect(() => {
    const onChange = () => {
      setFull(document.fullscreenElement !== null && document.fullscreenElement === stage.current);
      wake();
    };
    document.addEventListener("fullscreenchange", onChange);
    return () => {
      document.removeEventListener("fullscreenchange", onChange);
      clearTimeout(timer.current);
    };
  }, [wake]);

  const toggleFull = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else if (document.fullscreenEnabled) stage.current?.requestFullscreen().catch(fallback);
    else fallback();
  };
  return { stage, full, idle, wake, toggleFull };
}
