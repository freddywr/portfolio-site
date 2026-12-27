import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { homeFilms } from "../content/films";
import { menu, site } from "../content/site";
import { goTo, open } from "./helpers";

/** Which film fills the screen: 0, 1, 2. A fraction means the page is caught between two. */
const position = (page: Page) =>
  page.evaluate(() => {
    const screen = document.querySelector<HTMLElement>(".film")!.offsetHeight;
    const lengths = [...document.querySelectorAll<HTMLElement>(".film-rest")].map((rest) => screen + rest.offsetHeight);
    let y = scrollY;
    let film = 0;
    while (film < lengths.length - 1 && y >= lengths[film]!) y -= lengths[film++]!;
    return film + y / lengths[film]!;
  });
const restsOn = (page: Page, film: number) => expect.poll(() => position(page), { timeout: 3000 }).toBeCloseTo(film, 2);

for (const theme of ["dark", "light"] as const) {
  test(`no accessibility problems, ${theme}`, async ({ page }) => {
    await page.addInitScript((t) => localStorage.setItem("theme", t), theme);
    await open(page);
    await page.waitForTimeout(1200); // the titles have faded in
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(", ")}`)).toEqual([]);
  });
}

test("one key press moves exactly one film, and the last one lets go", async ({ page }) => {
  await open(page);
  await page.keyboard.press("ArrowDown");
  await restsOn(page, 1);
  await page.keyboard.press("ArrowDown");
  await restsOn(page, 2);
  await page.keyboard.press("End");
  await expect(page.getByRole("contentinfo").getByRole("button", { name: site.footerLine })).toBeInViewport();
});

test("a long flick of the wheel moves exactly one film", async ({ page, isMobile }) => {
  test.skip(isMobile, "phones have no wheel");
  await open(page);
  await page.mouse.move(400, 400);
  // Sent without waiting in between, as a real wheel does. Waiting stretched one flick over seconds on a busy computer.
  await Promise.all([40, 120, 100, 80, 60, 45, 30, 20, 12, 6, 3].map((size) => page.mouse.wheel(0, size)));
  await restsOn(page, 1);
  await page.waitForTimeout(600);
  expect(await position(page)).toBeCloseTo(1, 2);
});

test("a flick that arrives late, on a slow computer, still moves one film, and the next flick moves again", async ({ page, isMobile }) => {
  test.skip(isMobile, "phones have no wheel");
  await open(page);
  await page.mouse.move(400, 400);
  for (const size of [120, 100, 80, 60, 45, 30, 20, 12]) {
    await page.mouse.wheel(0, size);
    await page.waitForTimeout(220); // the tail outlasts the glide, with gaps in it
  }
  await restsOn(page, 1);
  await page.waitForTimeout(700);
  await page.mouse.wheel(0, 60);
  await restsOn(page, 2);
});

test("films move on by themselves and stop at the last", async ({ page }) => {
  test.setTimeout(40_000);
  await page.clock.install();
  await open(page);
  for (const film of [1, 2, 2]) {
    await page.clock.runFor(8000);
    await restsOn(page, film);
  }
});

test("only the film on screen plays, if we have its loop", async ({ page }) => {
  await open(page);
  const playing = () => page.evaluate(() => [...document.querySelectorAll("video")].filter((v) => !v.paused).map((v) => new URL(v.currentSrc).pathname.replace(".hevc", "").replace("-phone", "")));
  for (const [i, film] of homeFilms.entries()) {
    if (i) await page.keyboard.press("ArrowDown");
    await restsOn(page, i);
    await expect.poll(playing).toEqual(film.loop ? [film.loop] : []);
  }
});

test("the opening film starts from the page itself, before any script", async ({ browser, baseURL, isMobile, viewport }) => {
  const context = await browser.newContext({ baseURL, isMobile, viewport, javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("/");
  await expect.poll(() => page.locator(".film video").first().evaluate((v: HTMLVideoElement) => v.currentTime)).toBeGreaterThan(0);
  await context.close();
});

test("a phone that refuses to start films by itself starts them at the first touch", async ({ page }) => {
  // What an iPhone does in Low Power Mode, as far as we know: play() is refused until the visitor touches the page.
  await page.addInitScript(() => {
    const play = HTMLMediaElement.prototype.play;
    let touched = false;
    addEventListener("click", () => (touched = true), { capture: true });
    HTMLMediaElement.prototype.play = function () {
      if (touched) return play.call(this);
      this.pause();
      return Promise.reject(new DOMException("", "NotAllowedError"));
    };
  });
  await open(page);
  const film = page.locator(".film video").first();
  await expect(film).not.toHaveClass(/playing/);
  // A touch on the film opens the whole film (Fred, 26 Dec), so its loop starts once that is closed.
  await page.route("https://*.vimeo.com/**", (route) => route.abort());
  await page.locator(".film-open").first().click();
  await expect(page.locator(".player")).toBeVisible();
  await expect(film).not.toHaveClass(/playing/);
  await page.getByRole("button", { name: "Close film" }).click();
  await expect(film).toHaveClass(/playing/);
  await expect(film).toHaveJSProperty("paused", false);
});

test("browsers may keep the films, so a second visit doesn't download them again", async ({ page, request }) => {
  await open(page);
  const files = await page.evaluate(() => [...document.querySelectorAll("video source")].map((s) => s.getAttribute("src") ?? s.getAttribute("data-src") ?? ""));
  expect(files.length).toBeGreaterThan(0);
  for (const file of files) {
    const answer = await request.head(file);
    expect(answer.status(), file).toBe(200);
    expect(answer.headers()["cache-control"], file).toContain("immutable");
  }
});

test("the header and the arrow invert against the picture", async ({ page }) => {
  await open(page);
  for (const part of [".head", ".hud-in.invert"]) await expect(page.locator(part)).toHaveCSS("mix-blend-mode", "difference");
  // An ancestor that forms its own layer would leave the arrow blending with nothing.
  await expect(page.locator(".hud")).toHaveCSS("z-index", "auto");
});

test("in dark mode everything behind the last film's titles thins out into the grain", async ({ page }) => {
  await open(page);
  const layers = page.locator(".film").last().locator(".media, .scrim-r");
  expect(await layers.count()).toBeGreaterThan(1);
  for (const layer of await layers.all()) await expect(layer).toHaveCSS("mask-image", /^linear-gradient\((0deg|to top), rgba\(0, 0, 0, 0\) 0/);
});

test("a film without a picture says so", async ({ page }) => {
  await open(page);
  await expect(page.locator(".reel").getByText("Image missing")).toHaveCount(homeFilms.filter((film) => !film.still).length);
});

test("the light/dark choice is remembered", async ({ page }) => {
  await open(page);
  const light = page.getByRole("switch", { name: "Light mode" });
  await light.press("Space");
  await expect(light).toBeChecked();
  expect(await position(page)).toBe(0); // Space pressed the switch and did not scroll
  await page.reload();
  await expect(light).toBeChecked();
});

test("the menu opens, holds the page still, and Escape hands focus back", async ({ page, isMobile }) => {
  await open(page);
  const film = isMobile ? 0 : 1; // on a computer the menu icon only takes over from the words once the page has moved
  if (film) await page.keyboard.press("ArrowDown");
  await restsOn(page, film);
  const button = page.getByRole("button", { name: "Menu", exact: true });
  await button.click();
  const dialog = page.getByRole("dialog", { name: "Menu" });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("link")).toHaveText(menu.map(({ label }) => label));
  await expect(dialog).toHaveCSS("opacity", "1");
  const { violations } = await new AxeBuilder({ page }).include("dialog.menu").analyze();
  expect(violations.map((v) => v.id)).toEqual([]);
  await page.keyboard.press("ArrowDown");
  await page.waitForTimeout(900);
  expect(await position(page)).toBeCloseTo(film, 2);
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(button).toBeFocused();
  await button.click();
  await dialog.getByRole("link", { name: "Contact" }).click();
  await expect(page.getByRole("contentinfo").getByRole("button", { name: site.footerLine })).toBeInViewport();
});

test("the four words fold into the menu icon when the page moves, and come back at the top", async ({ page, isMobile }) => {
  await open(page);
  const words = page.locator(".links");
  const icon = page.locator(".menu-btn");
  if (isMobile) {
    await expect(words).toBeHidden();
    await expect(icon).toHaveCSS("opacity", "1");
    return;
  }
  const folded = async (yes: boolean) => {
    await expect(words.locator("a").first()).toHaveCSS("opacity", yes ? "0" : "1");
    await expect(icon).toHaveCSS("opacity", yes ? "1" : "0");
    // Only the one on show can be reached by keyboard.
    expect(await page.evaluate(() => [".links", ".menu-btn"].map((s) => document.querySelector<HTMLElement>(s)!.inert))).toEqual([yes, !yes]);
  };
  await expect(words.getByRole("link")).toHaveText(menu.map(({ label }) => label));
  await folded(false);
  await page.keyboard.press("ArrowDown");
  await folded(true);
  // Each word has shrunk onto the icon's place.
  const places = await page.evaluate(() => {
    const at = (el: Element) => el.getBoundingClientRect();
    const icon = at(document.querySelector(".lines")!);
    return [...document.querySelectorAll(".head-link")].map((word) => ({ x: at(word).left + at(word).width / 2 - icon.left - icon.width / 2, y: at(word).top + at(word).height / 2 - icon.top - icon.height / 2 }));
  });
  for (const { x, y } of places) {
    expect(Math.abs(x)).toBeLessThanOrEqual(1);
    expect(Math.abs(y)).toBeLessThanOrEqual(14);
  }
  await page.keyboard.press("ArrowUp");
  await folded(false);
});

test("the header goes to Contact", async ({ page, isMobile }) => {
  await open(page);
  await goTo(page, "Contact", isMobile);
  await expect(page.getByRole("contentinfo").getByRole("button", { name: site.footerLine })).toBeInViewport();
});

test("reduced motion: nothing plays or moves on by itself", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.clock.install();
  await open(page);
  await page.clock.runFor(15_000);
  expect(await position(page)).toBe(0);
  await page.keyboard.press("ArrowDown");
  await restsOn(page, 1);
  // Work's hover clips already carry their address, so "nothing plays" is checked on what has really arrived: nothing.
  const videos = await page.evaluate(() => [...document.querySelectorAll("video")].map((v) => ({ paused: v.paused, arrived: v.readyState })));
  expect(videos.length).toBeGreaterThan(0);
  expect(videos.every((v) => v.paused && v.arrived === 0)).toBe(true);
  expect(await page.evaluate(() => [...document.querySelectorAll<HTMLVideoElement>(".film video")].every((v) => !v.currentSrc))).toBe(true);
});

for (const [width, height] of [[320, 568], [390, 844], [844, 390], [720, 450], [1000, 800], [1440, 900]] as const) {
  test(`fits at ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await open(page);
    const fit = await page.evaluate(async () => {
      await document.fonts.ready;
      await new Promise((done) => setTimeout(done, 700));
      const box = (s: string) => document.querySelector(s)!.getBoundingClientRect();
      return {
        sideways: document.documentElement.scrollWidth - innerWidth,
        nameToButton: box(".theme-btn").left - box(".name").right,
        titleTop: box(".film.on .client").top - box(".name").bottom,
        titleBottom: innerHeight - box(".film.on .title").bottom,
        // Measured on the letters, for every film: the longest title must stay clear of the arrow.
        titleToArrow: Math.min(...[...document.querySelectorAll(".film .title")].map((title) => {
          const letters = document.createRange();
          letters.selectNodeContents(title);
          return box(".hint").left - letters.getBoundingClientRect().right;
        })),
      };
    });
    expect(fit.sideways).toBeLessThanOrEqual(0);
    expect(fit.nameToButton).toBeGreaterThanOrEqual(8);
    expect(fit.titleTop).toBeGreaterThan(0);
    expect(fit.titleBottom).toBeGreaterThan(0);
    expect(fit.titleToArrow).toBeGreaterThanOrEqual(16);
  });
}

test("each film credits the director of the version on screen", async ({ page }) => {
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 844 });
    await open(page);
    for (const [i, film] of homeFilms.entries()) {
      const name = (width <= 600 && film.phoneDirector) || film.director;
      expect((await page.locator(".director").nth(i).innerText()).toLowerCase()).toBe(`director ${name}`.toLowerCase());
    }
  }
});

test("each film keeps its own shape, and all of it scrolls past behind the titles", async ({ page }) => {
  for (const [width, height] of [[1440, 800], [1920, 950], [820, 1180], [390, 800]] as const) {
    await page.setViewportSize({ width, height });
    await open(page);
    for (const [i, { ratio }] of homeFilms.entries()) {
      const film = page.locator(".film").nth(i);
      const read = () =>
        film.evaluate((el) => {
          const frame = el.querySelector(".frame")!.getBoundingClientRect();
          const titles = el.querySelector(".titles")!.getBoundingClientRect();
          return { y: scrollY, top: frame.top, bottom: frame.bottom, shape: frame.width / frame.height, titles: titles.bottom, film: el.getBoundingClientRect().top };
        });
      const rest = await page.locator(".film-rest").nth(i).evaluate((el) => el.getBoundingClientRect().height);
      const stop = await page.evaluate(
        (n) => [...document.querySelectorAll<HTMLElement>(".film-rest")].slice(0, n).reduce((y, el) => y + el.offsetHeight + document.querySelector<HTMLElement>(".film")!.offsetHeight, 0),
        i,
      );
      // Read in the frame after the scroll, before the page glides back to the nearest film. A glide left over
      // from the last reading can still move the page, so only a reading taken where we asked for counts.
      const at = async (y: number) => {
        let seen = { ...(await read()), y: -1 };
        await expect(async () => {
          await page.evaluate((to) => new Promise<void>((ok) => { scrollTo({ top: to, behavior: "instant" }); requestAnimationFrame(() => requestAnimationFrame(() => ok())); }), y);
          seen = await read();
          expect(Math.abs(seen.y - y)).toBeLessThanOrEqual(1);
        }).toPass({ timeout: 5000 });
        return seen;
      };
      const first = await at(stop);
      expect(Math.abs(first.top)).toBeLessThanOrEqual(1);
      if (width > 600 && width / ratio > height) {
        expect(Math.abs(first.shape - ratio)).toBeLessThan(0.01);
        const end = await at(stop + rest);
        expect(Math.abs(end.bottom - height)).toBeLessThanOrEqual(2); // the bottom edge of the picture has arrived
        expect(Math.abs(end.film)).toBeLessThanOrEqual(1); // and the film, with its titles, has not moved
      } else {
        expect(rest).toBe(0); // a tall screen is filled instead
        expect(first.bottom).toBeGreaterThanOrEqual(height - 1);
      }
    }
  }
});

test("the other films' stills wait for the opening film, and come at once if the visitor scrolls", async ({ page }) => {
  const stills: string[] = [];
  page.on("request", (request) => {
    if (/_next\/image.*(focusrite|amazon)/.test(request.url())) stills.push(request.url());
  });
  await page.route(/\/films\/.*\.mp4/, () => {}); // the opening film never arrives
  await page.goto("/", { waitUntil: "domcontentloaded" });
  const next = page.locator(".film picture").nth(1);
  await expect(next).toBeHidden();
  await page.waitForTimeout(1000);
  expect(stills).toEqual([]);
  await page.evaluate(() => scrollBy(0, 1));
  await expect.poll(() => stills.length).toBeGreaterThan(0);
  await expect(page.locator(".film").nth(1).locator("img")).toHaveJSProperty("complete", true);
});
