import Image from "next/image";
import type { CSSProperties } from "react";
import { brands } from "@/content/site";
import { Ticker } from "./Ticker";

/**
 * The brands Fred has worked with, drifting past above Work. There four times over, so a few small logos still fill a wide screen.
 * It can be pulled sideways like the testimonials, and sets off from its first logo as it comes into view (Fred, 27 Dec).
 */
export function LogoStrip() {
  return (
    <section id="logos" aria-label="Brands">
      <Ticker className="logos" label="Brands" drag fromStart>
        <ul>
          {Array.from({ length: 4 }, () => brands).flat().map(({ name, logo, size }, i) => {
            const again = i >= brands.length;
            return (
              <li key={i} aria-hidden={again || undefined}>
                {logo ? <Image {...logo} alt={again ? "" : name} style={{ "--size": size } as CSSProperties} unoptimized /> : <span className="display">{name}</span>}
              </li>
            );
          })}
        </ul>
      </Ticker>
    </section>
  );
}
