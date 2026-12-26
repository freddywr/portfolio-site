import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { vimeoPlayer } from "../content/vimeo";
import { types, work } from "../content/work";
import { goTo, ink } from "./helpers";

test("the header goes to the Work wall, which shows every film", async ({ page, isMobile }) => {
  await page.goto("/");
  await goTo(page, "Work", isMobile);
  const tiles = page.locator(".tile");
  await expect(tiles).toHaveCount(work.length);
  await expect(tiles.first()).toBeInViewport();
  await expect.poll(async () => Math.round((await ink(page, ".filter-btn")).top - (await page.evaluate(() => scrollY)))).toBeGreaterThanOrEqual(71); // FILTER lands just under the header
  for (const [i, { title, client }] of work.entries()) await expect(tiles.nth(i)).toContainText([title, client].filter(Boolean).join(" "));
  await expect(page.locator(".work").getByText("Image missing")).toHaveCount(work.filter((project) => !project.still).length);
});

test("only films with a Vimeo link can be pressed", async ({ page }) => {
  await page.goto("/#work");
  await expect(page.locator("button.tile")).toHaveCount(work.filter((project) => project.vimeo).length);
  await expect(page.locator(".player iframe")).toHaveCount(0);
});

test("Vimeo links are turned into player links", () => {
  const start = "https://player.vimeo.com/video/123456";
  const ours = "controls=0&unmute_button=0&keyboard=0&title=0&byline=0&portrait=0&playsinline=1&dnt=1"; // Vimeo's own controls off
  expect(vimeoPlayer("https://vimeo.com/123456")).toBe(`${start}?${ours}`);
  expect(vimeoPlayer("https://vimeo.com/123456/ab12cd?share=copy")).toBe(`${start}?h=ab12cd&${ours}`);
  expect(vimeoPlayer("https://player.vimeo.com/video/123456?h=ab12cd")).toBe(`${start}?h=ab12cd&${ours}`);
  expect(() => vimeoPlayer("https://vimeo.com/fred")).toThrow();
  expect(() => vimeoPlayer("https://notvimeo.com/123456")).toThrow();
});

/** How far the page is from where the arrow leaves it: the strip under the films in the middle of the screen. */
const fromStrip = (page: Page) => page.locator(".here").evaluate((strip) => Math.abs(strip.getBoundingClientRect().top - parseFloat(getComputedStyle(strip).scrollMarginTop)));

test("the arrow on the last film carries on to the strip below", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".bar i").first()).toHaveClass(/on|done/);
  await page.locator(".film").last().evaluate((film) => scrollTo(0, (film as HTMLElement).offsetHeight * 2));
  await expect(page.locator(".film").last()).toHaveClass(/on/);
  await page.getByRole("button", { name: "Next", exact: true }).press("Enter"); // it never stops nudging, so a click would wait forever
  await expect.poll(() => fromStrip(page)).toBeLessThanOrEqual(1);
});

test("the arrow still reaches the strip when the page stalls on the way", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".bar i").first()).toHaveClass(/on|done/);
  // Pressed just short of the last film's resting place, on a computer that freezes for a moment.
  await page.locator(".film").last().evaluate((film) => scrollTo(0, (film as HTMLElement).offsetHeight * 2));
  await expect(page.locator(".film").last()).toHaveClass(/on/);
  await page.evaluate(() => {
    let stalls = 3;
    addEventListener("scroll", () => {
      const began = performance.now();
      if (stalls-- > 0) while (performance.now() - began < 250);
    });
    document.querySelector<HTMLElement>(".hint")!.click();
  });
  await expect.poll(() => fromStrip(page)).toBeLessThanOrEqual(1);
  await page.waitForTimeout(600); // and it stays there
  expect(await fromStrip(page)).toBeLessThanOrEqual(1);
});

for (const theme of ["dark", "light"] as const) {
  test(`Work has no accessibility problems, ${theme}`, async ({ page }) => {
    await page.addInitScript((t) => localStorage.setItem("theme", t), theme);
    await page.goto("/#work");
    const { violations } = await new AxeBuilder({ page }).include(".work").analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(", ")}`)).toEqual([]);
  });
}

for (const [width, columns] of [[320, 1], [390, 1], [1000, 2], [1440, 3]] as const) {
  test(`the wall is ${columns} across at ${width}px, on the page margin`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/#work");
    await page.evaluate(() => document.fonts.ready);
    const wall = await page.evaluate(() => {
      const tiles = [...document.querySelectorAll(".tile")].map((tile) => tile.getBoundingClientRect());
      const margin = parseFloat(getComputedStyle(document.querySelector(".work")!).paddingLeft);
      const row = tiles.filter((tile) => Math.abs(tile.top - tiles[0]!.top) < 1);
      const names = [...document.querySelectorAll<HTMLElement>(".names .display")];
      return {
        columns: row.length,
        left: row[0]!.left - margin,
        right: document.documentElement.clientWidth - margin - row.at(-1)!.right,
        gap: row[1] ? row[1].left - row[0]!.right : 6,
        shape: tiles[0]!.width / tiles[0]!.height,
        sideways: document.documentElement.scrollWidth - innerWidth,
        // Measured on the letters: each name must fit on one line, 12px clear of the tile's right edge.
        cutOff: names.filter((name) => {
          const letters = document.createRange();
          letters.selectNodeContents(name);
          const room = name.closest(".tile")!.getBoundingClientRect().right - letters.getBoundingClientRect().right;
          return room < 12 || letters.getClientRects().length > 1;
        }).map((name) => name.textContent),
      };
    });
    expect(wall.columns).toBe(columns);
    expect(Math.abs(wall.left)).toBeLessThan(1);
    expect(Math.abs(wall.right)).toBeLessThan(1);
    expect(wall.gap).toBeCloseTo(6, 0);
    expect(wall.shape).toBeCloseTo(16 / 9, 1);
    expect(wall.sideways).toBeLessThanOrEqual(0);
    expect(wall.cutOff).toEqual([]);
  });
}

test("a clip fades in over its still the way SLAPS does it, on the films and the tiles", async ({ page }) => {
  await page.goto("/");
  // Stand-ins for the clips, so this holds before any film files are in.
  for (const place of [".film .media", ".tile"]) {
    const fade = await page.locator(place).first().evaluate((el) => {
      const clip = el.appendChild(document.createElement("video"));
      const before = getComputedStyle(clip).opacity;
      clip.classList.add("playing");
      const [started, ...others] = clip.getAnimations(); // the fade, and nothing else
      const timing = started?.effect?.getTiming();
      const result = { before, others: others.length, duration: timing?.duration, easing: timing?.easing };
      started?.finish();
      return { ...result, after: getComputedStyle(clip).opacity };
    });
    expect(fade).toEqual({ before: "0", others: 0, duration: 400, easing: "ease-in", after: "1" });
  }
});

test("clips are ready before the mouse arrives, and never fetched on touch screens", async ({ page, isMobile }) => {
  await page.goto("/");
  const ready = () => page.evaluate(() => [...document.querySelectorAll<HTMLVideoElement>(".tile video")].map((v) => v.readyState > 0));
  expect((await ready()).some(Boolean)).toBe(false);
  await page.locator("#work").scrollIntoViewIfNeeded();
  if (isMobile) {
    await page.waitForTimeout(1000);
    expect((await ready()).some(Boolean)).toBe(false);
  } else await expect.poll(async () => (await ready()).every(Boolean)).toBe(true);
});

test("a home film's Work tile plays the same file as the home page", async ({ page }) => {
  await page.goto("/");
  const files = (where: string) =>
    page.locator(where).evaluateAll((videos) =>
      videos.map((video) => {
        const source = [...video.querySelectorAll("source")].filter((s) => !s.media.includes("max-width")).at(-1);
        return source?.getAttribute("src") ?? source?.dataset.src;
      }),
    );
  const home = await files(".film video");
  expect(home).toHaveLength(3);
  expect(home).not.toContain(undefined);
  expect((await files(".tile video")).slice(0, 3)).toEqual(home);
});

test("the filter shows one type at a time, and closing it brings everything back", async ({ page }) => {
  await page.goto("/#work");
  const button = page.getByRole("button", { name: "Filter" });
  const list = page.getByRole("group", { name: "Show" });
  const shown = () => page.locator(".wall li:visible .tile").evaluateAll((tiles) => tiles.map((tile) => tile.querySelector(".brand")!.textContent));
  await expect(list.getByRole("button", { name: "All" })).toBeHidden();
  await button.press("Enter");
  await expect(button).toHaveAttribute("aria-expanded", "true");
  for (const type of types) {
    const films = work.filter(({ tags }) => tags.includes(type));
    expect(films.length, type).toBeGreaterThan(0); // never an empty wall
    const choice = list.getByRole("button", { name: `${type} ${films.length}`, exact: true });
    await choice.click();
    await expect(choice).toHaveAttribute("aria-pressed", "true");
    expect(await shown()).toEqual(films.map(({ client }) => client));
  }
  // Tiles that glide end up exactly on the grid.
  await expect.poll(() => page.locator(".wall li:visible").evaluateAll((tiles) => tiles.filter((tile) => tile.getAnimations().length).length)).toBe(0);
  const { violations } = await new AxeBuilder({ page }).include(".filter").analyze();
  expect(violations.map((v) => v.id)).toEqual([]);
  await button.click();
  await expect(button).toHaveAttribute("aria-expanded", "false");
  expect(await shown()).toHaveLength(work.length);
});

for (const width of [320, 390, 820, 1100, 1440]) {
  test(`the open filter lines up with the wall and stays on the page at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/#work");
    await page.getByRole("button", { name: "Filter" }).press("Enter");
    await page.waitForTimeout(500);
    const found = await page.evaluate(() => {
      const box = (el: Element) => el.getBoundingClientRect();
      const tiles = [...document.querySelectorAll(".tile")].map(box);
      const choices = [...document.querySelectorAll(".filter-list button")].map(box);
      return { column: tiles.some((tile) => Math.abs(tile.left - choices[0]!.left) <= 1), over: Math.max(...choices.map((c) => c.right)) - innerWidth, above: tiles[0]!.top - Math.max(...choices.map((c) => c.bottom)) };
    });
    expect(found.column).toBe(true);
    expect(found.over).toBeLessThan(0);
    expect(found.above).toBeGreaterThanOrEqual(8);
  });
}
