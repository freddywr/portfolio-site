import { site } from "@/content/site";
import { Menu } from "./Menu";
import { ThemeSwitch } from "./ThemeSwitch";

export function Header() {
  return (
    <header className="head">
      <a className="name" href="#top" data-ink>
        {site.name} <span className="role">{site.role}</span>
      </a>
      <div className="controls">
        <ThemeSwitch />
        <Menu />
      </div>
    </header>
  );
}
