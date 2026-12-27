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

test("a phone that refuses to start films by itself plays every film after one swipe", async ({ page, isMobile }) => {
  test.skip(!isMobile, "swiping is for phones");
  // The strictest a phone can be: only a film that was asked to play during a touch may play from then on.
  // WebKit's code reads like that for Low Power Mode. Not seen on a real iPhone.
  await page.addInitScript(() => {
    const play = HTMLMediaElement.prototype.play;
    const allowed = new WeakSet<HTMLMediaElement>();
    let touching = false;
    for (const type of ["touchend", "click"]) {
      addEventListener(type, () => {
        touching = true;
        setTimeout(() => (touching = false));
      }, { capture: true });
    }
    HTMLMediaElement.prototype.play = function () {
      if (touching) allowed.add(this);
      if (allowed.has(this)) return play.call(this);
      this.pause();
      return Promise.reject(new DOMException("", "NotAllowedError"));
    };
  });
  await open(page);
  const films = page.locator(".film");
  await expect(films.locator("video.playing")).toHaveCount(0);
  const client = await page.context().newCDPSession(page);
  const touch = (type: string, y?: number) => client.send("Input.dispatchTouchEvent", { type, touchPoints: y === undefined ? [] : [{ x: 200, y }] } as never);
  await touch("touchStart", 600);
  for (const y of [560, 500, 420]) await touch("touchMove", y);
  await touch("touchEnd");
  // The second film arrives by the swipe, and the third by itself.
  for (const next of [1, 2]) {
    await expect(films.nth(next)).toHaveClass(/on/, { timeout: 12000 });
    await expect(films.nth(next).locator("video")).toHaveClass(/playing/);
    await expect(films.nth(next).locator("video")).toHaveJSProperty("paused", false);
  }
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
  const film = isMobile ? 0 : 1; // on a computer the menu button only takes over from the words once the page has moved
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

test('the four words close up into the letters of "Menu" when the page moves, and come back at the top', async ({ page, isMobile }) => {
  await open(page);
  const words = page.locator(".links");
  const button = page.locator(".menu-btn");
  await expect(button).toHaveText("Menu");
  if (isMobile) {
    await expect(words).toBeHidden();
    await expect(button).toHaveCSS("opacity", "1");
    return;
  }
  const folded = async (yes: boolean) => {
    await expect(words.locator("a").first()).toHaveCSS("opacity", yes ? "0" : "1");
    await expect(button).toHaveCSS("opacity", yes ? "1" : "0");
    // Only the one on show can be reached by keyboard.
    expect(await page.evaluate(() => [".links", ".menu-btn"].map((s) => document.querySelector<HTMLElement>(s)!.inert))).toEqual([yes, !yes]);
  };
  await expect(words.getByRole("link")).toHaveText(menu.map(({ label }) => label));
  await folded(false);
  await page.keyboard.press("ArrowDown");
  await folded(true);
  // Each word has closed up into the place of its own letter.
  await page.waitForTimeout(300);
  const off = await page.evaluate(() => {
    const letters = [...document.querySelectorAll(".letters i")].map((el) => el.getBoundingClientRect());
    return [...document.querySelectorAll(".head-link")].map((el, i) => {
      const [word, letter] = [el.getBoundingClientRect(), letters[i]!];
      return Math.max(Math.abs(word.left - letter.left), Math.abs(word.right - letter.right), Math.abs(word.top - letter.top));
    });
  });
  expect(off).toHaveLength(4);
  expect(Math.max(...off)).toBeLessThanOrEqual(1);
  await page.keyboard.press("ArrowUp");
  await folded(false);
});

test('on phones "Creative Producer" closes up into the end of the name when the page moves, and comes back at the top', async ({ page, isMobile }) => {
  await open(page);
  const link = page.getByRole("link", { name: `${site.name} ${site.role}` }); // screen readers always get both
  const role = link.locator(".role > span");
  await expect(role).toHaveText(site.role.split(" "));
  const folded = async (yes: boolean) => {
    for (const word of await role.all()) await expect(word).toHaveCSS("opacity", yes ? "0" : "1");
    await expect(link.locator(".who")).toHaveCSS("opacity", "1");
  };
  await folded(false);
  await page.keyboard.press("ArrowDown");
  await restsOn(page, 1);
  await folded(isMobile);
  if (!isMobile) return; // there is room for it on a computer
  // Each word has closed up into the place of its own letter, the C and the K.
  await page.waitForTimeout(300);
  const off = await page.evaluate(() => {
    const name = document.querySelector(".name .who")!.firstChild as Text;
    const words = [...document.querySelectorAll(".name .role > span")];
    return words.map((el, i) => {
      const range = document.createRange();
      range.setStart(name, name.length - words.length + i);
      range.setEnd(name, name.length - words.length + i + 1);
      const [word, letter] = [el.getBoundingClientRect(), range.getBoundingClientRect()];
      return Math.max(Math.abs(word.left - letter.left), Math.abs(word.right - letter.right));
    });
  });
  expect(off).toHaveLength(2);
  expect(Math.max(...off)).toBeLessThanOrEqual(1);
  // The space it leaves belongs to the film again: only the name itself goes to the top.
  const box = (await role.first().evaluate((el) => ({ x: (el as HTMLElement).offsetLeft + 20, y: el.getBoundingClientRect().top + 10 })))!;
  expect(await page.evaluate(({ x, y }) => document.elementFromPoint(x, y)!.closest(".head") === null, box)).toBe(true);
  await page.keyboard.press("ArrowUp");
  await folded(false);
});

test("the light/dark button sits in the middle of the letters, wherever a browser puts them in their line", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page);
  await page.addStyleTag({ content: "main, footer, .top-bar, .grain { visibility: hidden !important }" });
  /** The middle of what is really drawn, from the picture. */
  const middles = async () => {
    const picture = (await page.screenshot({ clip: { x: 0, y: 0, width: page.viewportSize()!.width, height: 80 } })).toString("base64");
    return page.evaluate(async (data) => {
      const image = new Image();
      image.src = `data:image/png;base64,${data}`;
      await image.decode();
      const scale = image.width / innerWidth;
      const canvas = Object.assign(document.createElement("canvas"), { width: image.width, height: image.height });
      const pen = canvas.getContext("2d")!;
      pen.drawImage(image, 0, 0);
      const shown = [".who", ".theme-disc", ".links", ".letters"].map((s) => document.querySelector(s)!).filter((el) => el.getClientRects().length && !el.closest("[inert]"));
      return shown.map((el) => {
        const { left, width } = el.getBoundingClientRect();
        const { data: dots } = pen.getImageData(Math.floor(left * scale), 0, Math.ceil(width * scale), canvas.height);
        const lit = [...Array(canvas.height).keys()].filter((y) => dots.subarray(y * Math.ceil(width * scale) * 4, (y + 1) * Math.ceil(width * scale) * 4).some((v, i) => i % 4 === 1 && v > 127));
        return (lit[0]! + lit.at(-1)! + 1) / 2 / scale;
      });
    }, picture);
  };
  const [name, button, menuWords] = await middles();
  expect(Math.abs(button! - name!)).toBeLessThanOrEqual(0.75);
  expect(Math.abs(menuWords! - name!)).toBeLessThanOrEqual(0.75);
  // iPhones set this font lower in its line than Chrome on Linux does. Here it goes lower too, and the button has to go with it.
  await page.evaluate(async () => {
    const family = getComputedStyle(document.querySelector(".name")!).fontFamily.split(",")[0]!.replaceAll('"', "");
    const face = [...document.styleSheets].flatMap((sheet) => [...sheet.cssRules]).find((rule): rule is CSSFontFaceRule => rule instanceof CSSFontFaceRule && rule.style.getPropertyValue("font-family").replaceAll('"', "") === family && rule.cssText.includes("url("))!;
    const file = new URL(face.cssText.match(/url\("?([^")]+)/)![1]!, face.parentStyleSheet!.href!).href;
    document.fonts.add(await new FontFace("lower", `url("${file}")`, { ascentOverride: "110%", descentOverride: "10%", lineGapOverride: "0%" }).load());
    document.head.append(Object.assign(document.createElement("style"), { textContent: ".head * { font-family: lower !important }" }));
  });
  const [lowName, lowButton] = await middles();
  expect(lowName! - name!).toBeGreaterThan(1.5);
  expect(Math.abs(lowButton! - lowName!)).toBeLessThanOrEqual(0.75);
});

for (const theme of ["dark", "light"] as const) {
  test(`the bar behind the header is see-through over the films, then solid in the page's own colour and grain, ${theme}`, async ({ page }) => {
    await page.addInitScript((t) => localStorage.setItem("theme", t), theme);
    await open(page);
    const bar = page.locator(".top-bar");
    for (const film of [0, 1, 2]) {
      if (film) await page.keyboard.press("ArrowDown");
      await restsOn(page, film);
      await expect(bar).toHaveCSS("opacity", "0");
    }
    // As the last film starts to leave (on a computer the rest of its picture scrolls through first), the bar turns solid, well before the title gets there.
    await page.evaluate(() => scrollTo(0, scrollY + [...document.querySelectorAll<HTMLElement>(".film-rest")].at(-1)!.offsetHeight + 60));
    await expect(bar).toHaveAttribute("data-solid");
    await expect(bar).toHaveCSS("opacity", "1");
    const found = await page.evaluate(() => {
      const box = (s: string) => document.querySelector(s)!.getBoundingClientRect();
      const grains = [...document.querySelectorAll(".grain")].map((grain) => ({
        from: `${grain.getBoundingClientRect().left} ${grain.getBoundingClientRect().top}`,
        look: `${getComputedStyle(grain).opacity} ${getComputedStyle(grain).mixBlendMode}`,
        frames: [...grain.children].map((frame) => (frame as HTMLElement).style.backgroundImage),
        clock: grain.getAnimations({ subtree: true }).map((move) => Math.round(Number(move.startTime))),
      }));
      return {
        titleBelow: box(".film.last .titles").top - box(".top-bar").bottom,
        header: box(".head").bottom - box(".top-bar").bottom,
        colours: [".top-bar", "html"].map((s) => getComputedStyle(document.querySelector(s)!).backgroundColor),
        grains,
      };
    });
    expect(found.titleBelow).toBeGreaterThan(100);
    expect(Math.abs(found.header)).toBeLessThanOrEqual(1);
    expect(found.colours[0]).toBe(found.colours[1]);
    // The same pictures, from the same corner, in step: otherwise the bar's edge would show.
    expect(found.grains).toHaveLength(2);
    expect(found.grains[0]!.frames.every((frame) => frame.startsWith("url("))).toBe(true);
    expect(found.grains[1]).toEqual(found.grains[0]);
    await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
    await expect(bar).toHaveCSS("opacity", "1");
    await page.evaluate(() => scrollTo(0, 0));
    await expect(bar).toHaveCSS("opacity", "0");
  });
}

test("the shading keeps the words readable and leaves the rest of the film bright", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page);
  // The hardest picture there is: a white one. What is left of it is what the shading lets through.
  await page.addStyleTag({ content: ".film img { visibility: hidden } .film .frame { background: #fff } .head, .titles, .director, .hud, .grain { visibility: hidden }" });
  const picture = (await page.screenshot()).toString("base64");
  const left = await page.evaluate(async (data) => {
    const image = new Image();
    image.src = `data:image/png;base64,${data}`;
    await image.decode();
    const canvas = Object.assign(document.createElement("canvas"), { width: innerWidth, height: innerHeight });
    const pen = canvas.getContext("2d")!;
    pen.drawImage(image, 0, 0, innerWidth, innerHeight);
    const at = (x: number, y: number) => pen.getImageData(Math.round(x), Math.round(y), 1, 1).data[0]! / 255;
    const middle = (s: string) => {
      const letters = document.createRange();
      letters.selectNodeContents(document.querySelector(s)!);
      const { left, top, width, height } = letters.getBoundingClientRect();
      return at(left + width / 2, top + height / 2);
    };
    return { film: at(innerWidth * 0.45, innerHeight * 0.4), name: middle(".name"), client: middle(".film.on .client"), director: middle(".film.on .director") };
  }, picture);
  expect(left.film).toBeGreaterThan(0.9);
  expect(left.name).toBeLessThan(0.38);
  expect(left.client).toBeLessThan(0.65);
  expect(left.director).toBeLessThan(0.45);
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
    if (/films%2F(focusrite|amazon)/.test(request.url())) stills.push(request.url());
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
