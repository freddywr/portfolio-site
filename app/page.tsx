import { About } from "@/components/About";
import { DotStrip } from "@/components/DotStrip";
import { Films } from "@/components/Films";
import { LogoStrip } from "@/components/LogoStrip";
import { Testimonials } from "@/components/Testimonials";
import { WorkWall } from "@/components/WorkWall";
import { homeFilms } from "@/content/films";
import { site } from "@/content/site";
import { work } from "@/content/work";

export default function Home() {
  return (
    <main id="top">
      <h1 className="sr">
        {site.name}, {site.role}
      </h1>
      <Films films={homeFilms} />
      <DotStrip />
      <LogoStrip />
      <WorkWall projects={work} />
      <About />
      <Testimonials />
    </main>
  );
}
