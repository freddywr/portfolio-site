import { Films } from "@/components/Films";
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
      <WorkWall projects={work} />
    </main>
  );
}
