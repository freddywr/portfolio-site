import { site } from "@/content/site";
import { Controls } from "./Controls";
import { TopBar } from "./TopBar";

export function Header() {
  return (
    <>
      <TopBar />
      <header className="head">
        <a className="name" href="#top" data-ink>
          {site.name} <span className="role">{site.role}</span>
        </a>
        <Controls />
      </header>
    </>
  );
}
