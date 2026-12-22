"use client";

import { useRef } from "react";
import { menu } from "@/content/site";

/** The menu button and the full-screen menu. A native dialog, so Escape and keyboard focus are handled by the browser. */
export function Menu() {
  const dialog = useRef<HTMLDialogElement>(null);
  const close = () => dialog.current?.close();
  return (
    <>
      <button className="menu-btn" type="button" aria-label="Menu" aria-haspopup="dialog" onClick={() => dialog.current?.showModal()}>
        <span className="lines" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
      </button>
      <dialog className="menu" aria-label="Menu" ref={dialog}>
        <button className="menu-close" type="button" aria-label="Close menu" onClick={close}>
          <i aria-hidden="true" />
          <i aria-hidden="true" />
        </button>
        <nav>
          <ul>
            {menu.map(({ label, href }) => (
              <li key={label}>
                {href ? (
                  <a className="display" href={href} data-ink onClick={close}>
                    {label}
                  </a>
                ) : (
                  <span className="display" data-ink>
                    {label}
                    <small className="label">Not built</small>
                  </span>
                )}
              </li>
            ))}
          </ul>
        </nav>
      </dialog>
    </>
  );
}
