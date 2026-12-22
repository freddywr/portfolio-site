import { testimonials } from "@/content/about";
import { Scramble } from "./Scramble";
import { Ticker } from "./Ticker";

/** All the testimonials in one slow sideways strip. With reduced motion it stands still and scrolls by hand. */
export function Testimonials() {
  return (
    <section className="testimonials" aria-labelledby="testimonials-title">
      <h2 className="sr" id="testimonials-title">
        Testimonials
      </h2>
      <Ticker className="slider" label="Testimonials">
        <div className="strip">
          {[...testimonials, ...testimonials].map(({ quote, name, job }, i) => (
            <figure key={i} aria-hidden={i >= testimonials.length || undefined}>
              <blockquote>{quote}</blockquote>
              <figcaption>
                <Scramble text={name} onSight />
                <small>
                  <Scramble text={job} onSight />
                </small>
              </figcaption>
            </figure>
          ))}
        </div>
      </Ticker>
    </section>
  );
}
