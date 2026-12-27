import { Controls } from "./Controls";
import { Name } from "./Name";
import { TopBar } from "./TopBar";

export function Header() {
  return (
    <>
      <TopBar />
      <header className="head">
        <Name />
        <Controls />
      </header>
    </>
  );
}
