import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { about, awards, clients, experience, testimonials } from "../content/about";
import { brands, site } from "../content/site";
import { goTo } from "./helpers";

const strips = [".climber.one ul", ".climber.two ul", ".strip", ".logos ul"];
const rate = (page: Page, strip: string) => page.locator(strip).evaluate((el) => el.getAnimations()[0]?.playbackRate ?? 0);

test("the header goes to About, which holds the current job, clients and testimonials", async ({ page, isMobile }) => {
  await page.goto("/");
  await goTo(page, "About", isMobile);
  const section = page.locator(".about");
  await expect(section.locator(".c-intro")).toBeInViewport();
  await expect(section.getByText(about.intro)).toBeVisible();
  await expect(section.getByRole("link", { name: "LinkedIn" })).toHaveAttribute("href", site.links.linkedin);
  await expect(section.locator(".row.now")).toHaveCount(1);
  await expect(section.locator(".row.now")).toContainText(experience[0]!.title);
  for (const { name } of clients) await expect(section.locator(".c-clients").getByAltText(name, { exact: true })).toBeAttached();
  // Everything in a strip is there twice so it can loop, but is read out once.
  await expect(section.locator(".c-clients li:not([aria-hidden])")).toHaveCount(clients.length);
  for (const { name } of brands) expect(clients.filter((client) => client.name === name), `${name}, from the home strip, is here once`).toHaveLength(1); // Fred, 27 Dec
  await expect(page.locator(".strip figure:not([aria-hidden])")).toHaveCount(testimonials.length);
});

test("the email button on the headshot copies the address", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/#about");
  await page.evaluate(() => navigator.clipboard.writeText(""));
  const button = page.locator(".c-portrait button");
  await button.click();
  await expect(button).toHaveText("Email copied");
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(site.email);
});

test("each role links to its company's site, and lights up under the mouse and from the keyboard", async ({ page, isMobile }) => {
  await page.goto("/#about");
  const rows = page.locator(".roles .row");
  await expect(rows).toHaveCount(experience.length);
  for (const [i, { title, site: address }] of experience.entries()) {
    const row = rows.nth(i);
    await expect(row).toContainText(title);
    if (!address) {
      await expect(row).not.toHaveAttribute("href");
      await expect(row.locator(".visit")).toHaveCount(0);
      continue;
    }
    await expect(row).toHaveAttribute("href", address);
    await expect(row).toHaveAttribute("target", "_blank");
    await expect(row).toHaveAccessibleName(/Visit site \(opens in a new tab\)$/);
  }
  const box = (i: number) => rows.nth(i).evaluate((el) => getComputedStyle(el, "::before").opacity);
  if (isMobile) return; // no mouse; the arrow is simply always there
  await rows.first().hover();
  await expect.poll(() => box(0)).toBe("1");
  await expect(rows.first().locator(".visit")).toHaveCSS("opacity", "1");
  await rows.nth(1).hover();
  await expect.poll(() => box(1)).toBe("1");
  await expect.poll(() => box(0)).toBe("0");
  // The lit-up row is one line: the title and location are gone, and the years, company and "Visit site" sit level.
  for (const gone of [".t", ".tag"]) await expect(rows.nth(1).locator(gone)).toHaveCSS("opacity", "0");
  // Measured on the letters themselves, because the years' own box is as tall as the whole row.
  const uneven = () =>
    rows.nth(1).evaluate((row) => {
      const letters = [row.children[0]!, row.querySelector(".t + .quiet")!, row.querySelector(".visit > span")!].map((el) => {
        const range = document.createRange();
        range.selectNodeContents(el.firstChild!);
        const { top, height } = range.getBoundingClientRect();
        return top + height / 2;
      });
      const box = row.getBoundingClientRect();
      return Math.max(...letters, box.top + box.height / 2) - Math.min(...letters, box.top + box.height / 2);
    });
  for (const width of [1440, 1001]) {
    await page.setViewportSize({ width, height: 900 });
    await rows.nth(1).hover();
    await expect.poll(uneven).toBeLessThanOrEqual(1);
  }
  // Nothing to visit: Freelance lights up but keeps its title.
  await rows.nth(2).hover();
  await expect.poll(() => box(2)).toBe("1");
  await expect(rows.nth(2).locator(".t")).toHaveCSS("opacity", "1");
  await page.mouse.move(2, 2);
  await rows.first().focus();
  await page.keyboard.press("Tab");
  await expect(rows.nth(1)).toBeFocused();
  await expect.poll(() => box(1)).toBe("1");
});

for (const theme of ["dark", "light"] as const) {
  test(`a lit-up role stays readable, ${theme}`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.addInitScript((t) => localStorage.setItem("theme", t), theme);
    await page.goto("/#about");
    await page.locator(".row.now").focus();
    await page.keyboard.press("Tab");
    await page.keyboard.press("Shift+Tab");
    const lowest = (row: Element) => {
      const paint = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
      const over = (...colours: string[]) => {
        for (const colour of colours) {
          paint.fillStyle = colour;
          paint.fillRect(0, 0, 1, 1);
        }
        const [r, g, b] = [...paint.getImageData(0, 0, 1, 1).data].map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
        return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
      };
      const box = getComputedStyle(row, "::before").backgroundColor;
      return Math.min(
        ...[...row.querySelectorAll(".t, .quiet, .tag, .visit")].filter((el) => getComputedStyle(el).opacity !== "0").map((el) => {
          const { color, backgroundColor } = getComputedStyle(el);
          const [a, b] = [over(box, backgroundColor, color), over(box, backgroundColor)];
          return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
        }),
      );
    };
    await page.waitForTimeout(700);
    expect(await page.locator(".row.now").evaluate(lowest)).toBeGreaterThanOrEqual(4.5);
    const plain = page.locator(".roles div.row").first(); // no site, so the title and location stay
    await plain.hover();
    await page.waitForTimeout(700);
    expect(await plain.evaluate(lowest)).toBeGreaterThanOrEqual(4.5);
  });
}

test("cards fill in as they scroll into view, and none stay hidden", async ({ page }) => {
  await page.goto("/");
  const row = page.locator(".c-awards .rise").first();
  await expect(row).toHaveCSS("opacity", "0");
  for (const card of await page.locator(".about .card").all()) {
    await card.evaluate((el) => el.scrollIntoView({ block: "center" }));
    await expect(card).toHaveClass(/\bin\b/);
  }
  await expect(row).toHaveCSS("opacity", "1");
});

test("the strips slow down under the mouse but never stop", async ({ page, isMobile }) => {
  test.skip(isMobile, "no mouse on a phone");
  await page.goto("/#about");
  for (const strip of strips) {
    const box = page.locator(strip).locator("..");
    await box.scrollIntoViewIfNeeded();
    expect(await rate(page, strip)).toBe(1);
    await box.hover();
    await expect.poll(() => rate(page, strip)).toBeCloseTo(0.2, 1);
    await page.mouse.move(2, 2);
    await expect.poll(() => rate(page, strip)).toBeCloseTo(1, 1);
  }
});

for (const [what, box, moving] of [["testimonials", ".slider", ".strip"], ["logos", ".logos", ".logos ul"]] as const) test(`the ${what} can be held, pulled and flicked, and drift on afterwards`, async ({ page }) => {
  await page.goto("/");
  const slider = page.locator(box);
  await slider.evaluate((el) => scrollTo(0, el.getBoundingClientRect().top + scrollY - 300));
  await expect.poll(() => page.locator(moving).evaluate((el) => el.getAnimations()[0]?.playState)).toBe("running");
  const { x, y, width } = (await slider.boundingBox())!;
  const at = () => page.locator(moving).evaluate((strip) => strip.getBoundingClientRect().left);
  const [from, middle] = [x + width * 0.8, y + 23];
  await page.mouse.move(from, middle);
  await page.mouse.down();
  await expect.poll(() => rate(page, moving)).toBe(0); // it stands still in the hand
  const start = await at();
  await page.mouse.move(from - 150, middle, { steps: 5 });
  await expect.poll(async () => Math.round((await at()) - start)).toBe(-150); // and follows it exactly
  await page.waitForTimeout(150);
  await page.mouse.up(); // set down, not thrown
  await expect.poll(() => rate(page, moving)).toBeGreaterThan(0);
  await page.mouse.down();
  const before = await at();
  await page.mouse.move(from - 250, middle, { steps: 3 });
  await page.mouse.up(); // thrown: it carries on past the hand
  await expect.poll(async () => (await at()) - before).toBeLessThan(-140);
});

test("an award shows Fred's role from the keyboard too", async ({ page }) => {
  await page.goto("/#about");
  const award = page.locator(".award").first();
  await expect(award).toContainText(awards[0]!.role);
  await award.focus();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Shift+Tab");
  await expect(award.locator(".role > span")).toHaveCSS("opacity", "1");
});

test("Fred's name steps aside while a card is behind it", async ({ page }) => {
  await page.goto("/");
  const name = page.locator(".head .name");
  await expect(name).toHaveCSS("opacity", "1");
  await page.locator(".c-background").evaluate((card) => scrollTo(0, card.getBoundingClientRect().top + scrollY - 10));
  await expect(name).toHaveCSS("opacity", "0");
  await page.evaluate(() => scrollTo(0, 0));
  await expect(name).toHaveCSS("opacity", "1");
});

test("every testimonial's line and name sit level", async ({ page }) => {
  await page.goto("/");
  const tops = (selector: string) => page.locator(selector).evaluateAll((found) => [...new Set(found.map((el) => Math.round(el.getBoundingClientRect().top)))]);
  expect(await tops(".strip blockquote")).toHaveLength(1);
  expect(await tops(".strip figcaption")).toHaveLength(1);
  expect(await tops(".strip small")).toHaveLength(1);
});

test("the messages arrive in turn as glass, and play again each time the headshot comes back", async ({ page }) => {
  await page.goto("/");
  const bubbles = page.locator(".message .glass");
  await expect(bubbles).toHaveText([...about.chat, about.chatButton]);
  const jump = (selector: string) => page.locator(selector).evaluate((el) => el.scrollIntoView({ block: "center", behavior: "instant" }));
  for (const elsewhere of [".testimonials", ".wall"]) {
    await jump(".c-portrait");
    await expect(page.locator(".dots")).toHaveClass(/\bon\b/);
    await expect(bubbles.first()).toHaveCSS("opacity", "1");
    await expect(bubbles.last()).toHaveCSS("opacity", "0");
    await expect(bubbles.last()).toHaveCSS("opacity", "1");
    await expect(page.locator(".dots")).toHaveCSS("opacity", "0");
    for (const bubble of await bubbles.all()) await expect(bubble).toHaveCSS("backdrop-filter", /url\(.*#lens-/);
    await jump(elsewhere);
    await expect(bubbles.first()).toHaveCSS("opacity", "0");
  }
});

test("reaching the email button by keyboard brings every message in at once", async ({ page }) => {
  await page.goto("/");
  await page.locator(".chat button").focus();
  for (const bubble of await page.locator(".message .glass").all()) await expect(bubble).toHaveCSS("opacity", "1", { timeout: 1000 });
});

test("labels unscramble every time they come into view, down and back up, without moving", async ({ page }) => {
  await page.goto("/");
  const label = page.locator(".c-education .lab");
  const jump = (selector: string) => page.locator(selector).evaluate((el) => el.scrollIntoView({ block: "center", behavior: "instant" }));
  const widest = () => label.locator("> span").evaluate((el) => Math.round(Math.max(...[...el.children].map((child) => child.getBoundingClientRect().width), 0)));
  for (const elsewhere of [".testimonials", ".wall"]) {
    await jump(elsewhere);
    await expect(label.locator(".unread")).toHaveText("Education"); // hidden, waiting for its turn
    const before = await widest();
    await jump(".c-education .lab");
    await expect(label.locator(".noise").first()).toBeAttached();
    expect(Math.abs((await widest()) - before)).toBeLessThanOrEqual(1);
    await expect(label.locator(".noise")).toHaveCount(0);
    await expect(label).toHaveText("Education");
  }
});

test("every logo and the headshot load", async ({ page }) => {
  await page.goto("/#about");
  const pictures = page.locator(".about img");
  expect(await pictures.count()).toBeGreaterThan(clients.length);
  await pictures.evaluateAll((found) => found.forEach((img) => ((img as HTMLImageElement).loading = "eager")));
  await expect.poll(() => pictures.evaluateAll((found) => (found as HTMLImageElement[]).filter((img) => !img.complete || !img.naturalWidth).map((img) => img.src))).toEqual([]);
});

test("reduced motion: everything is there at once, and the testimonials and the logos scroll by hand", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.locator(".c-awards .rise").first()).toHaveCSS("opacity", "1");
  for (const strip of strips) expect(await page.locator(strip).evaluate((el) => el.getAnimations().filter((a) => a.playState === "running").length)).toBe(0);
  for (const slider of [page.locator(".slider"), page.locator(".logos")]) {
    await expect(slider).toHaveAttribute("tabindex", "0");
    await slider.focus();
    await page.keyboard.press("ArrowRight");
    await expect.poll(() => slider.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);
  }
});

for (const theme of ["dark", "light"] as const) {
  test(`About and the testimonials have no accessibility problems, ${theme}`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" }); // rows already in place, so their contrast is measured too
    await page.addInitScript((t) => localStorage.setItem("theme", t), theme);
    await page.goto("/#about");
    await expect(page.locator(".slider")).toHaveAttribute("tabindex", "0"); // the page has finished starting up
    const { violations } = await new AxeBuilder({ page }).include(".about").include(".testimonials").analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(", ")}`)).toEqual([]);
  });
}

for (const width of [320, 390, 1000, 1440]) {
  test(`cards sit on the Work wall's columns and nothing is cut off at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/#about");
    await page.evaluate(() => document.fonts.ready);
    const found = await page.evaluate(() => {
      const box = (el: Element) => el.getBoundingClientRect();
      const near = (a: number, b: number) => Math.abs(a - b) <= 1;
      const tiles = [...document.querySelectorAll(".tile")].map(box);
      const cards = [...document.querySelectorAll(".about .card")];
      const grid = box(document.querySelector(".cards")!);
      const text = [...document.querySelectorAll(".about .card :is(p, .t, .what, .btn, .chat > *, .row > span)")].filter((el) => !el.closest(".climber") && !el.classList.contains("sr"));
      return {
        sideways: document.documentElement.scrollWidth - innerWidth,
        offLeft: cards.filter((card) => !tiles.some((tile) => near(tile.left, box(card).left))).map((card) => card.className),
        offRight: cards.filter((card) => !tiles.some((tile) => near(tile.right, box(card).right))).map((card) => card.className),
        // The last card of each column ends on the same line.
        ends: innerWidth > 1000 ? [".c-background", ".c-clients", ".c-awards"].filter((card) => !near(box(document.querySelector(card)!).bottom, grid.bottom)) : [],
        cutOff: text.filter((el) => box(el).right > box(el.closest(".card")!).right - 12 || el.scrollWidth > el.clientWidth + 1).map((el) => el.textContent),
      };
    });
    expect(found).toEqual({ sideways: 0, offLeft: [], offRight: [], ends: [], cutOff: [] });
  });
}
