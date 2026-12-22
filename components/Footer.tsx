import { site } from "@/content/site";
import { CopyEmail } from "./CopyEmail";

export function Footer() {
  const { linkedin, instagram, cv } = site.links;
  return (
    <footer className="foot" id="contact">
      <CopyEmail className="display big" email={site.email} label={site.footerLine} done="Email copied" ink />
      <div className="bottom">
        <nav className="label" aria-label="Contact">
          <CopyEmail className="link" email={site.email} label={site.email} done="Copied to clipboard" />
          <a className="link" href={linkedin} target="_blank" rel="noopener">
            LinkedIn
          </a>
          <a className="link" href={instagram} target="_blank" rel="noopener">
            Instagram
          </a>
          <a className="link" href={cv} target="_blank" rel="noopener">
            Download CV
          </a>
        </nav>
        <span className="label">
          © {new Date().getFullYear()} {site.name} · {site.role}
        </span>
      </div>
    </footer>
  );
}
