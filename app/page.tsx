import { About } from "@/components/About";
import { Films } from "@/components/Films";
import { PlayerProvider } from "@/components/Player";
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
      <PlayerProvider>
        <Films films={homeFilms} />
        <WorkWall projects={work} />
        <About />
        <Testimonials />
      </PlayerProvider>
    </main>
  );
}
