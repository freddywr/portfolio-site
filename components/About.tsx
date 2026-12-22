import Image from "next/image";
import { about, agencies, awards, clients, education, experience, licences, type Brand, type Row } from "@/content/about";
import { site } from "@/content/site";
import { CopyEmail } from "./CopyEmail";
import { Glass } from "./Glass";
import { Reveal } from "./Reveal";
import { Scramble } from "./Scramble";
import { Ticker } from "./Ticker";

/** Fred's old About cards, with square corners: one grid with shared row lines, and columns that end together. */
export function About() {
  return (
    <section className="about" id="about" aria-labelledby="about-title">
      <h2 className="sr" id="about-title">
        About
      </h2>
      <div className="cards">
        <div className="card c-intro">
          <p>{about.intro}</p>
          <div className="btns">
            <a className="btn" href={site.links.cv} target="_blank" rel="noopener">
              <svg viewBox="0 0 12 12" aria-hidden="true">
                <path d="M6 1.5v6M3.2 5 6 7.8 8.8 5M2 10.5h8" fill="none" stroke="currentColor" strokeWidth="1.3" />
              </svg>
              Download CV
            </a>
            <a className="btn" href={site.links.linkedin} target="_blank" rel="noopener">
              LinkedIn
            </a>
          </div>
        </div>

        <div className="card c-portrait">
          {about.portrait ? (
            <Image src={about.portrait} alt={`${site.name}, black and white portrait`} fill sizes="(max-width:600px) 100vw, (max-width:1000px) 50vw, 33vw" />
          ) : (
            <span className="miss label">Image missing</span>
          )}
          <div className="chat">
            {about.chat.map((line) => (
              <Glass key={line}>{line}</Glass>
            ))}
            <Glass className="bright">
              <CopyEmail email={site.email} label={about.chatButton} done="Email copied" />
            </Glass>
          </div>
        </div>

        <div className="card c-experience">
          <Label text="Experience" />
          <Rows rows={experience} />
          <CopyEmail className="btn strong" email={site.email} label={site.footerLine} done="Email copied" />
          <div className="agencies">
            <p>Agencies I&apos;ve Collaborated With</p>
            <Ticker className="climber one" label="Agencies">
              <Brands brands={agencies} />
            </Ticker>
          </div>
        </div>

        <div className="stack">
          <div className="card c-background">
            <Label text="Background" />
            {about.background.map((paragraph) => (
              <p className="rise" key={paragraph}>
                {paragraph.split("*").map((part, i) => (i % 2 ? <b key={i}>{part}</b> : part))}
              </p>
            ))}
            <Image className="signature" src="/about/signature.webp" alt={`${site.name}’s signature`} width={326} height={104} unoptimized />
          </div>
          <div className="card c-photos">
            <span className="miss label">Image missing</span>
          </div>
        </div>

        <div className="card c-education">
          <Label text="Education" />
          <Rows rows={education} />
        </div>

        <div className="card c-licences">
          <Label text="Licenses + Certifications" />
          <ul className="rows">
            {licences.map(({ title, issued, logo }) => (
              <li className={logo ? "licence rise" : "rise"} key={title}>
                {logo && <Image src={logo} alt="" width={48} height={48} unoptimized />}
                <span>
                  {title}
                  <span className="quiet">{issued}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="card c-clients">
          <Label text="Clients" />
          <Ticker className="climber two" label="Clients">
            <Brands brands={clients} />
          </Ticker>
        </div>

        <div className="card c-awards">
          <Label text="Awards" />
          <ul>
            {awards.map(({ year, name, role, logo }) => (
              // Focusable, so the role that appears on hover can be reached from the keyboard too.
              <li className={logo ? "award rise" : "award plain rise"} key={year + name} tabIndex={0}>
                <span className="quiet">{year}</span>
                {logo && <Image src={logo} alt="" width={48} height={48} unoptimized />}
                <span className="what">
                  {name}
                  <span className="role">
                    <span>{role}</span>
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <Reveal />
    </section>
  );
}

function Label({ text }: { text: string }) {
  return (
    <h3 className="lab">
      <Scramble text={text} onSight />
    </h3>
  );
}

function Rows({ rows }: { rows: Row[] }) {
  return (
    <ul className="rows">
      {rows.map(({ years, title, place, tag, now }) => (
        <li className={now ? "row now rise" : "row rise"} key={years + title}>
          <span className="quiet">{years}</span>
          <span>
            <span className="t">{title}</span>
            <span className="quiet">
              {place}
              <span className="tag">{tag}</span>
            </span>
          </span>
        </li>
      ))}
    </ul>
  );
}

/** The list twice over, so the strip can loop. Screen readers only get the first. */
function Brands({ brands }: { brands: Brand[] }) {
  // Two columns need an even number, or the second copy would start in the wrong one.
  const even = brands.length % 2 ? [...brands, ...brands] : brands;
  const twice = [...even, ...even];
  return (
    <ul>
      {twice.map(({ name, logo }, i) => (
        <li key={i} aria-hidden={i >= brands.length || undefined}>
          {logo ? <Image {...logo} alt={i < brands.length ? name : ""} style={{ maxWidth: `min(100%, 124px, ${logo.width / 2}px)` }} unoptimized /> : name}
        </li>
      ))}
    </ul>
  );
}
