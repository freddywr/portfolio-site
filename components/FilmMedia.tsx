import { getImageProps } from "next/image";
import type { Film } from "@/content/films";
import { ClipSources } from "./Clip";

/** With reduced motion no source matches, so nothing downloads or plays. */
const MOTION = "(prefers-reduced-motion:no-preference)";

/** A film's still, with its loop on top, moving as one picture. If there is no still yet, it says so. */
export function FilmMedia({ film, first }: { film: Film; first: boolean }) {
  if (!film.still)
    return (
      <div className="media">
        <div className="frame">
          <span className="miss label">Image missing</span>
        </div>
      </div>
    );

  const shared = { alt: `Still from ${film.title} for ${film.client}`, sizes: "100vw" };
  const load = first ? { loading: "eager", fetchPriority: "high" } as const : { loading: "lazy" } as const;
  const wide = getImageProps({ ...shared, ...load, src: film.still, width: 1920, height: Math.round(1920 / film.ratio) }).props;
  const tall = film.phoneStill && getImageProps({ ...shared, src: film.phoneStill, width: 1080, height: 1920 }).props;
  return (
    <div className="media">
      <div className="frame">
        <picture>
          {tall && <source media="(max-width:600px)" srcSet={tall.srcSet} sizes={tall.sizes} />}
          {/* eslint-disable-next-line jsx-a11y/alt-text -- the alt text is in the props */}
          <img {...wide} />
        </picture>
        {film.loop && (
          <video muted loop playsInline autoPlay={first} preload={first ? "auto" : "none"} aria-hidden="true" tabIndex={-1}>
            {/* The opening film is in the page itself, so it starts downloading before any script has run. reel.ts loads the others. */}
            <ClipSources src={film.loop} media={`${MOTION} and (min-width:601px)`} waiting={!first} />
            <ClipSources src={film.phoneLoop ?? film.loop} media={`${MOTION} and (max-width:600px)`} waiting={!first} />
          </video>
        )}
      </div>
    </div>
  );
}
