/** Once the page has moved this far, the words in the header close up. */
export const hasMoved = () => scrollY > 40;

/** Sends a word to the place of one letter: how far it travels, and how narrow it gets (globals.css uses both). offsetLeft ignores transforms, so this is safe at any moment. */
export function sendTo(word: HTMLElement, left: number, width: number) {
  word.style.setProperty("--dx", `${left + width / 2 - word.offsetLeft - word.offsetWidth / 2}px`);
  word.style.setProperty("--sx", String(width / word.offsetWidth));
}
