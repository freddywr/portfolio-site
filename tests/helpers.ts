import { expect, type Page } from "@playwright/test";

/** Opens the page and waits until the films respond: the script has started once the bar shows the first film. */
export const open = async (page: Page) => {
  await page.goto("/");
  await expect(page.locator(".bar i").first()).toHaveClass(/on|done/);
};

/** Goes somewhere the way a visitor would: the words at the top of the page on a computer, the menu on a phone. */
export const goTo = async (page: Page, name: string, isMobile: boolean) => {
  if (!isMobile) return page.getByRole("navigation", { name: "Main" }).getByRole("link", { name }).click();
  await page.getByRole("button", { name: "Menu", exact: true }).click();
  await page.getByRole("dialog", { name: "Menu" }).getByRole("link", { name }).click();
};

/** Jumps to something, with its top edge `below` the top of the screen. */
export const jumpTo = (page: Page, selector: string, below = 0) =>
  page.locator(selector).first().evaluate((el, y) => scrollTo(0, el.getBoundingClientRect().top + scrollY - y), below);

/** Where the letters themselves are, not the boxes round them: the top of the first capital and its baseline, on the page. */
export const ink = (page: Page, selector: string) =>
  page.locator(selector).first().evaluate((el) => {
    const letters = document.createTreeWalker(el, NodeFilter.SHOW_TEXT).nextNode() as Text;
    const range = document.createRange();
    range.setStart(letters, 0);
    range.setEnd(letters, 1);
    const { fontWeight, fontSize, fontFamily } = getComputedStyle(letters.parentElement!);
    const pen = document.createElement("canvas").getContext("2d")!;
    pen.font = `${fontWeight} ${fontSize} ${fontFamily}`;
    const letter = pen.measureText(letters.data[0]!.toUpperCase());
    const base = range.getBoundingClientRect().top + scrollY + letter.fontBoundingBoxAscent;
    return { base, top: base - letter.actualBoundingBoxAscent };
  });

/** A busy computer hands over two reports at once: "not on screen" from a moment ago, then "on screen". Only the last one counts. */
export const lateReports = (page: Page) =>
  page.addInitScript(() => {
    const Plain = window.IntersectionObserver;
    window.IntersectionObserver = class extends Plain {
      constructor(tell: IntersectionObserverCallback, options?: IntersectionObserverInit) {
        super((entries, me) => {
          const old = entries.map(({ target }) => ({ target, isIntersecting: false, intersectionRatio: 0 }) as unknown as IntersectionObserverEntry);
          tell([...old, ...entries], me);
        }, options);
      }
    };
  });
