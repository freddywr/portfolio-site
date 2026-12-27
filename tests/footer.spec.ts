import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { site } from "../content/site";
import { lateReports, open } from "./helpers";

test.describe.configure({ timeout: 60_000 }); // some tests wait for the lozenges more than once

const foot = (page: Page) => page.getByRole("contentinfo");
const toFoot = (page: Page) => page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
const middle = (el: Locator) =>
  el.evaluate((node) => {
    const { left, top, width, height } = node.getBoundingClientRect();
    return { x: left + width / 2, y: top + height / 2 };
  });
/** Waits until the lozenges have fallen and come to rest: 3 to 7 seconds, and up to 14 on a machine four times slower. */
const settled = async (page: Page) => {
  const places = () => page.locator(".loz").evaluateAll((all) => all.map((el) => (el as HTMLElement).style.transform).join()); // to the last decimal: one that is slowly tipping over isn't at rest
  let before = "";
  await expect(async () => {
    const now = await places();
    const same = now === before && !now.includes(", -"); // none still above the screen
    before = now;
    expect(same).toBe(true);
  }).toPass({ intervals: [400], timeout: 20_000 });
};

/**
 * Presses, drags and lets go, 8ms apart by the events' own clock, as a real mouse reports them.
 * Without it a busy test machine stretches a flick into a slow pull, which rightly does nothing.
 */
const flick = async (page: Page, points: { x: number; y: number }[]) => {
  const mouse = await page.context().newCDPSession(page);
  const start = Date.now() / 1000;
  const send = (type: "mousePressed" | "mouseMoved" | "mouseReleased", at: { x: number; y: number }, step: number) =>
    mouse.send("Input.dispatchMouseEvent", { type, ...at, button: "left", buttons: type === "mouseReleased" ? 0 : 1, clickCount: 1, timestamp: start + step * 0.008 });
  await send("mousePressed", points[0]!, 0);
  for (const [i, point] of points.slice(1).entries()) {
    await send("mouseMoved", point, i + 1);
    await page.waitForTimeout(8);
  }
  await send("mouseReleased", points.at(-1)!, points.length);
};

test("the big last line copies the email address, and nothing is a mail link", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await open(page);
  await expect(page.locator('a[href^="mailto:"]')).toHaveCount(0);
  const line = foot(page).getByRole("button", { name: site.footerLine });
  await line.press("Enter");
  await expect(foot(page).getByRole("status")).toHaveText("Email copied");
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(site.email);
  await expect(foot(page).getByRole("status")).toContainText(`© ${new Date().getFullYear()} ${site.name}`, { timeout: 4000 });
});

test("a click or a tap on the big line copies the address and says so in the same big letters", async ({ page, context, isMobile }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await open(page);
  await toFoot(page);
  await settled(page);
  const line = page.locator(".foot .big");
  const press = async () => {
    const { x, y } = await middle(line);
    if (isMobile) await page.touchscreen.tap(x, y);
    else await page.mouse.click(x, y);
  };
  const left = (await line.boundingBox())!.x;
  await press();
  await expect(line).toHaveText("Email copied");
  expect(Math.abs((await line.boundingBox())!.x - left)).toBeLessThan(12); // still on the margin, by its new first letter
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(site.email);
  await expect(line).toHaveText(site.footerLine, { timeout: 4000 });
  // A phone browser that refuses the modern way still copies.
  await page.evaluate(async () => {
    await navigator.clipboard.writeText("");
    navigator.clipboard.writeText = () => Promise.reject(new Error("refused"));
  });
  await press();
  await expect(line).toHaveText("Email copied");
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(site.email);
});

test("the lozenges fall once, and then stay where they landed", async ({ page }) => {
  await open(page);
  await toFoot(page);
  await settled(page);
  const places = () => page.locator(".loz").evaluateAll((all) => all.map((el) => el.getBoundingClientRect()).map(({ x, y }) => ({ x, y: y + scrollY })));
  const moved = async () => Math.max(...(await places()).map(({ x, y }, i) => Math.hypot(x - landed[i]!.x, y - landed[i]!.y)));
  const landed = await places();
  await page.evaluate(() => scrollTo(0, 0));
  await page.waitForTimeout(400);
  await toFoot(page);
  expect(await moved()).toBeLessThan(2);
  await page.waitForTimeout(800);
  expect(await moved()).toBeLessThan(2);
  // A new width moves the letters: the lozenges are lying round them again at once, not falling.
  const { width, height } = page.viewportSize()!;
  await page.setViewportSize({ width: width - 40, height });
  await expect.poll(moved).toBeGreaterThan(10);
  for (const lozenge of await page.locator(".loz").all()) expect((await middle(lozenge)).y).toBeGreaterThan(height * 0.3);
});

test("one lozenge is the F of the tab icon, in black dots on red", async ({ page, request }) => {
  await open(page);
  const dots = (svg: string) => [...svg.matchAll(/cx="(\d+)" cy="(\d+)" r="([\d.]+)"/g)].map(([, ...dot]) => dot.join(" ")).sort();
  const icon = await (await request.get((await page.locator('link[rel="icon"][type="image/svg+xml"]').getAttribute("href"))!)).text();
  const lozenge = page.locator(".loz.dotted");
  expect(dots(await lozenge.innerHTML())).toEqual(dots(icon));
  expect(dots(icon)).toHaveLength(34);
  for (const theme of ["dark", "light"]) {
    await page.evaluate((t) => (document.documentElement.dataset.theme = t), theme);
    await expect(lozenge.locator("circle").first()).toHaveCSS("fill", "rgb(0, 0, 0)");
    expect(await lozenge.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe(await page.locator(".loz.red", { hasText: "Work" }).evaluate((el) => getComputedStyle(el).backgroundColor));
  }
});

test("the lozenges fall into view, on or beside the letters, and stay on the screen", async ({ page }) => {
  await open(page);
  await toFoot(page);
  await settled(page);
  const { width, height } = page.viewportSize()!;
  for (const lozenge of await page.locator(".loz").all()) {
    const { x, y } = await middle(lozenge);
    expect(x).toBeGreaterThan(0);
    expect(x).toBeLessThan(width);
    expect(y).toBeGreaterThan(height * 0.3);
    expect(y).toBeLessThan(height);
    await expect(lozenge).toHaveCSS("border-radius", "0px"); // square, like everything else (Fred, 27 Dec)
  }
});

test("the lozenges still fall on a computer too busy to keep up with the scroll", async ({ page }) => {
  await lateReports(page);
  await open(page);
  await toFoot(page);
  await settled(page);
  const { height } = page.viewportSize()!;
  for (const lozenge of await page.locator(".loz").all()) expect((await middle(lozenge)).y).toBeGreaterThan(height * 0.3);
});

test("one click plays with a lozenge, two open it, and the keyboard needs one press", async ({ page }) => {
  await open(page);
  await toFoot(page);
  await settled(page);
  // Click whichever of the two isn't lying under another one.
  const links = [{ name: "LinkedIn", href: site.links.linkedin }, { name: "Instagram", href: site.links.instagram }];
  await page.context().route(/linkedin|instagram/, (route) => route.fulfill({ body: "" }));
  let tried = false;
  for (const { name, href } of links) {
    const link = foot(page).getByRole("link", { name });
    await expect(link).toHaveAttribute("href", href);
    const { x, y } = await middle(link);
    if (!(await link.evaluate((el, at) => el.contains(document.elementFromPoint(at.x, at.y)), { x, y }))) continue;
    tried = true;
    let opened = 0;
    page.context().on("page", () => opened++);
    await page.mouse.click(x, y);
    await expect(foot(page).getByRole("status")).toHaveText(`Double click: open ${name}`);
    await page.waitForTimeout(600);
    expect(opened).toBe(0);
    await settled(page);
    const again = await middle(link);
    await Promise.all([page.context().waitForEvent("page"), page.mouse.dblclick(again.x, again.y, { delay: 20 })]);
    break;
  }
  expect(tried).toBe(true);
  await Promise.all([page.context().waitForEvent("page"), foot(page).getByRole("link", { name: "LinkedIn" }).press("Enter")]);
});

for (const [name, sideways, up, moves] of [["soft", 0, 30, 8], ["hard and at an angle", 170, 130, 5], ["very hard, off the top", 20, 320, 4]] as const) {
  test(`the arrow takes the page back to the top when thrown: ${name}`, async ({ page }) => {
    await open(page);
    await toFoot(page);
    await settled(page);
    const arrow = page.getByRole("button", { name: "Back to the top" });
    const { x, y } = await middle(arrow);
    // Lifted straight out of the pile by its own element, in case another lozenge lies on it.
    await arrow.evaluate((el) => (el.style.zIndex = "9"));
    const way = x > page.viewportSize()!.width / 2 ? -1 : 1;
    await page.mouse.move(x, y);
    await flick(page, Array.from({ length: moves + 1 }, (_, i) => ({ x: x + way * sideways * i, y: y - up * i })));
    await expect.poll(() => page.evaluate(() => scrollY), { timeout: 5000 }).toBe(0);
    await page.waitForTimeout(500);
    expect(await page.evaluate(() => scrollY)).toBe(0); // and it stays there
  });
}

test("clicking the arrow or moving it gently leaves the page alone, and the keyboard needs one press", async ({ page }) => {
  await open(page);
  await toFoot(page);
  await settled(page);
  const arrow = page.getByRole("button", { name: "Back to the top" });
  await arrow.evaluate((el) => (el.style.zIndex = "9"));
  const from = await page.evaluate(() => scrollY);
  const at = await middle(arrow);
  await page.mouse.click(at.x, at.y);
  await settled(page);
  const again = await middle(arrow);
  await page.mouse.dblclick(again.x, again.y, { delay: 20 });
  await settled(page);
  expect(await page.evaluate(() => scrollY)).toBe(from);
  const { x, y } = await middle(arrow);
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y - 40, { steps: 10 });
  await page.waitForTimeout(300);
  await page.mouse.up();
  await page.waitForTimeout(700);
  expect(await page.evaluate(() => scrollY)).toBe(from);
  await arrow.press("Enter");
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
});

for (const width of [320, 390, 1000, 1440]) {
  test(`the title is the last thing on the page, with the copyright on its baseline at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await open(page);
    await toFoot(page);
    const found = await page.evaluate(() => {
      const [small, foot] = [".say", ".foot"].map((s) => document.querySelector(s)!.getBoundingClientRect());
      /** The words themselves, not the box they sit in. */
      const words = (selector: string) => {
        const texts = document.createTreeWalker(document.querySelector(selector)!, NodeFilter.SHOW_TEXT);
        const lines: DOMRect[] = [];
        while (texts.nextNode()) {
          const range = document.createRange();
          range.selectNodeContents(texts.currentNode);
          lines.push(...[...range.getClientRects()].filter(({ width }) => width > 1));
        }
        return { left: Math.min(...lines.map(({ left }) => left)), right: Math.max(...lines.map(({ right }) => right)) };
      };
      /** The line the last letter stands on. */
      const baseline = (selector: string) => {
        const letters = document.createTreeWalker(document.querySelector(selector)!, NodeFilter.SHOW_TEXT);
        let last = letters.nextNode() as Text;
        for (let node = last; node; node = letters.nextNode() as Text) if (node.data.trim() && node.parentElement!.offsetParent) last = node;
        const range = document.createRange();
        range.setStart(last, last.length - 1);
        range.setEnd(last, last.length);
        const { fontWeight, fontSize, fontFamily } = getComputedStyle(last.parentElement!);
        const pen = document.createElement("canvas").getContext("2d")!;
        pen.font = `${fontWeight} ${fontSize} ${fontFamily}`;
        return range.getBoundingClientRect().top + pen.measureText("M").fontBoundingBoxAscent;
      };
      return {
        apart: baseline(".foot .big") - baseline(".say"),
        below: document.documentElement.scrollHeight - (foot!.bottom + scrollY),
        lift: document.documentElement.scrollHeight - (baseline(".foot .big") + scrollY),
        clear: words(".say").left - words(".foot .big").right,
        sideways: document.documentElement.scrollWidth - innerWidth,
        inside: innerWidth - small!.right,
      };
    });
    expect(Math.abs(found.apart)).toBeLessThanOrEqual(1);
    expect(found.below).toBeLessThanOrEqual(26); // nothing under it but the page margin
    if (width <= 600) expect(Math.abs(found.lift - 116)).toBeLessThanOrEqual(2); // 48px clear of the 68px that Chrome's toolbar covers on an iPhone (Fred, 27 Dec)
    expect(found.clear).toBeGreaterThanOrEqual(8);
    expect(found.inside).toBeGreaterThanOrEqual(12);
    expect(found.sideways).toBeLessThanOrEqual(0);
  });
}

test("reduced motion: the lozenges stand still in rows, and one click opens them", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page);
  await toFoot(page);
  await page.waitForTimeout(500);
  const boxes = await page.locator(".loz").evaluateAll((all) => all.map((el) => el.getBoundingClientRect()).map(({ left, right, top, bottom }) => ({ left, right, top, bottom })));
  const title = (await page.locator(".foot .big").boundingBox())!;
  for (const [i, a] of boxes.entries()) {
    expect(a.bottom).toBeLessThanOrEqual(title.y + 1);
    expect(boxes.slice(i + 1).some((b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom)).toBe(false);
  }
  await page.getByRole("button", { name: "Back to the top" }).click();
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
});

for (const theme of ["dark", "light"] as const) {
  test(`the footer has no accessibility problems, ${theme}`, async ({ page }) => {
    await page.addInitScript((t) => localStorage.setItem("theme", t), theme);
    await page.emulateMedia({ reducedMotion: "reduce" }); // side by side, so each one's contrast can be measured
    await open(page);
    await toFoot(page);
    const { violations } = await new AxeBuilder({ page }).include(".foot").analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(", ")}`)).toEqual([]);
  });
}
