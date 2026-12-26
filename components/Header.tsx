import { site } from "@/content/site";
import { Controls } from "./Controls";

export function Header() {
  return (
    <header className="head">
      <a className="name" href="#top" data-ink>
        {site.name} <span className="role">{site.role}</span>
      </a>
      <Controls />
    </header>
  );
}
