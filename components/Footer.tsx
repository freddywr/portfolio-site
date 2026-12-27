import { Shout } from "./Shout";

export function Footer() {
  return (
    <footer className="foot" id="contact">
      <Shout year={new Date().getFullYear()} />
    </footer>
  );
}
