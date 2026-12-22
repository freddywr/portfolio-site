import { Films } from "@/components/Films";
import { homeFilms } from "@/content/films";
import { site } from "@/content/site";

export default function Home() {
  return (
    <main id="top">
      <h1 className="sr">
        {site.name}, {site.role}
      </h1>
      <Films films={homeFilms} />
    </main>
  );
}
