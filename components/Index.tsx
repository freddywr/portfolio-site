"use client";

import { useEffect, useRef } from "react";
import { credits } from "@/content/credits";
import { work } from "@/content/work";
import { usePlayer, warmUp } from "./Player";
import { TILE_SIZES } from "./WorkWall";

const ADDRESS = "#index";

/**
 * Every credit in one red list, over the page. It opens and closes with the address, so any plain link to #index opens it,
 * it can be shared, and the browser's back button closes it. The ones we have a film for play it.
 */
export function Index() {
  const dialog = useRef<HTMLDialogElement>(null);
  const player = usePlayer();

  useEffect(() => {
    const follow = () => {
      if (location.hash !== ADDRESS) dialog.current?.close();
      else if (!dialog.current?.open) dialog.current?.showModal();
    };
    follow();
    addEventListener("hashchange", follow);
    return () => removeEventListener("hashchange", follow);
  }, []);
  const leaveAddress = () => {
    if (location.hash === ADDRESS) history.replaceState(history.state, "", location.pathname + location.search);
  };

  return (
    <dialog className="index" id="index" aria-labelledby="index-title" ref={dialog} onClose={leaveAddress}>
      <button className="menu-close" type="button" aria-label="Close index" onClick={() => dialog.current?.close()}>
        <i aria-hidden="true" />
        <i aria-hidden="true" />
      </button>
      <h2 className="display" id="index-title" data-ink>
        Index
      </h2>
      <table>
        <thead>
          <tr>
            {["No.", "Brand", "Title", "Year", "Role"].map((name) => (
              <th scope="col" key={name}>
                {name}
              </th>
            ))}
            <th scope="col">
              <span className="sr">Film</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {credits.map(({ brand, title, year, role, film }, i) => {
            const project = work.find(({ slug }) => slug === film);
            return (
              <tr key={brand + title}>
                <td className="n">{String(credits.length - i).padStart(3, "0")}</td>
                <td className="b">{brand}</td>
                <td className="t">{title}</td>
                <td className="y">{year}</td>
                <td className="r">{role}</td>
                <td className="f">
                  {/* Stretched over the whole row by the CSS. */}
                  {project?.vimeo && (
                    <button type="button" aria-haspopup="dialog" aria-label={`Play ${title}, ${brand}`} onPointerEnter={warmUp} onFocus={warmUp} onClick={() => player.play(project, TILE_SIZES)}>
                      <svg viewBox="0 0 12 14" aria-hidden="true">
                        <path d="M0 0l12 7-12 7z" fill="currentColor" />
                      </svg>
                    </button>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </dialog>
  );
}
