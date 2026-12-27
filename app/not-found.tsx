import type { Metadata } from "next";
import { LostDots } from "@/components/LostDots";
import { site } from "@/content/site";

export const metadata: Metadata = { title: `Page not found – ${site.name}`, alternates: {}, openGraph: null };

/** Any address that doesn't exist. The header and footer around it are the ones from every other page (layout.tsx). */
export default function NotFound() {
  return (
    <main id="top" className="lost">
      {/* The site's links are written for the home page ("#work"). This sends every one of them there from here. */}
      <base href="/" />
      <LostDots />
      <h1 className="display">
        <span className="sr">404: </span>
        {site.lost.line}
      </h1>
      <a className="display lost-home" href="#top">
        {site.lost.home}
      </a>
    </main>
  );
}
