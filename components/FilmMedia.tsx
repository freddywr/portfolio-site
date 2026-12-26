import { getImageProps } from "next/image";
import type { Film } from "@/content/films";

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
          <video data-src={film.loop} data-src-phone={film.phoneLoop} muted loop playsInline preload="none" aria-hidden="true" tabIndex={-1} />
        )}
      </div>
    </div>
  );
}
