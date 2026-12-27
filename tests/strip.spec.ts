import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { brands, site } from "../content/site";
import { ink, jumpTo, lateReports } from "./helpers";

for (const theme of ["dark", "light"] as const) {
  for (const width of [320, 390, 1000, 1440]) {
    test(`every gap from the last film to Work is the same at ${width}px, ${theme}`, async ({ page }) => {
      await page.addInitScript((t) => localStorage.setItem("theme", t), theme);
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/");
      await jumpTo(page, ".here", 200);
      await expect(page.locator(".here")).toHaveAttribute("data-lit");
      await page.waitForTimeout(800); // the last film's title has faded in
      const box = (selector: string) => page.locator(selector).first().evaluate((el) => ({ top: el.getBoundingClientRect().top + scrollY, bottom: el.getBoundingClientRect().bottom + scrollY }));
      const phone = width <= 600;
      const land = (await box(".here .map")).top + (phone ? 12 : 20); // half way through the land's fade, where the eye first meets it
      const logos = await box(".logos li");
      const gaps = [land - (await ink(page, ".film.last .title")).base, logos.top - (await ink(page, ".cap")).base, (await ink(page, ".filter-btn")).top - logos.bottom];
      for (const gap of gaps) expect(Math.abs(gap - (phone ? 96 : 160))).toBeLessThanOrEqual(2);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    });
  }
}

test("the lamps are drawn, sit on whole pixels and reach both edges of the screen", async ({ page }) => {
  await page.goto("/");
  await jumpTo(page, ".here", 200);
  await expect(page.locator(".here")).toHaveAttribute("data-lit");
  const found = await page.locator(".here").evaluate((strip) => {
    const field = strip.querySelector<HTMLCanvasElement>(".field")!;
    const box = field.getBoundingClientRect();
    const lit = (name: string) => {
      const canvas = strip.querySelector<HTMLCanvasElement>(name)!;
      if (!canvas.width) return false;
      const { data } = canvas.getContext("2d")!.getImageData(0, 0, canvas.width, canvas.height);
      return data.some((value, i) => i % 4 === 3 && value > 200);
    };
    const y = (box.top + scrollY) * devicePixelRatio;
    return { left: box.left, right: box.right - innerWidth, off: Math.abs(y - Math.round(y)), map: lit(".map"), mark: lit(".mark") };
  });
  expect(found.left).toBeLessThanOrEqual(0);
  expect(found.right).toBeGreaterThanOrEqual(-0.5);
  expect(found.off).toBeLessThan(0.05);
  expect(found).toMatchObject({ map: true, mark: true });
});

test("the clock shows the UK time and ticks, but not on phones", async ({ page, isMobile }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");
  await jumpTo(page, ".here", 200);
  await expect(page.locator(".here")).toHaveAttribute("data-lit");
  const clock = page.locator(".here .clock");
  await expect(page.getByText(site.strip.time)).toBeVisible({ visible: !isMobile });
  if (isMobile) return expect(clock).toBeHidden();
  const face = () => clock.evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL());
  const before = await face();
  await expect.poll(face, { timeout: 3000 }).not.toBe(before);
  const now = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", hour: "2-digit" }).format(new Date());
  await expect(clock).toHaveAttribute("aria-label", new RegExp(`, ${now}:\\d\\d$`));
  expect(errors).toEqual([]);
});

for (const width of [320, 390, 1000, 1440, 2560]) {
  test(`the red dot touches the bright UK, where Cardiff is, at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    await jumpTo(page, ".here", 200);
    await expect(page.locator(".here")).toHaveAttribute("data-lit");
    await expect(page.locator(".cap").first()).toHaveText("Cardiff, UK");
    const found = await page.locator(".here").evaluate((strip) => {
      const map = strip.querySelector<HTMLCanvasElement>(".map")!;
      const [at, pin] = [map, strip.querySelector(".ping")!].map((el) => el.getBoundingClientRect());
      const [x, y] = [pin!.left + pin!.width / 2 - at!.left, pin!.top + pin!.height / 2 - at!.top];
      const sharp = map.width / at!.width;
      // The lamp under the dot and the ones around it: the dot covers its own, which can be a grey one on the coast.
      const apart = parseFloat(getComputedStyle(strip.querySelector(".ping")!).getPropertyValue("--dot")) * sharp;
      const around = Math.round(apart * 1.5);
      const lamp = map.getContext("2d")!.getImageData(Math.round(x * sharp) - around, Math.round(y * sharp) - around, around * 2, around * 2).data;
      const degrees = (innerWidth <= 600 ? 150 : 224) / at!.width;
      return { bright: Math.max(...lamp.filter((_, i) => i % 4 === 3)), east: (x - at!.width / 2) * degrees + 8, lamp: 4 * degrees };
    });
    expect(found.bright).toBeGreaterThan(200);
    expect(Math.abs(found.east - -3.18)).toBeLessThanOrEqual(found.lamp); // degrees east: within a lamp of Cardiff
  });
}

test("on phones the land fades out before the edge of the screen", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await jumpTo(page, ".here", 200);
  await expect(page.locator(".here")).toHaveAttribute("data-lit");
  const edge = await page.locator(".here .map").evaluate((map: HTMLCanvasElement) => {
    const each = map.width / map.getBoundingClientRect().width;
    return Math.max(...map.getContext("2d")!.getImageData(0, 0, Math.round(6 * each), map.height).data.filter((_, i) => i % 4 === 3));
  });
  expect(edge).toBeLessThan(12);
});

test("the strip draws and the clock ticks on a computer too busy to keep up with the scroll", async ({ page, isMobile }) => {
  await lateReports(page);
  await page.goto("/");
  await jumpTo(page, ".here", 200);
  await expect(page.locator(".here")).toHaveAttribute("data-lit");
  if (isMobile) return; // phones have no clock
  const face = () => page.locator(".here .clock").evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL());
  const before = await face();
  await expect.poll(async () => (await face()) === before, { timeout: 3000 }).toBe(false);
});

test("the lamps make way for the mouse or a finger, come back, and never hold up scrolling", async ({ page, isMobile }) => {
  await page.goto("/");
  await jumpTo(page, ".here", 200);
  await expect(page.locator(".here")).toHaveAttribute("data-lit");
  const box = (await page.locator(".mark").boundingBox())!;
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2]; // the middle of the mark's plus
  const lit = () =>
    page.locator(".here").evaluate(
      (strip, [cx, cy]) => {
        const canvas = strip.querySelector<HTMLCanvasElement>(strip.hasAttribute("data-stirred") ? ".field" : ".mark")!;
        const at = canvas.getBoundingClientRect();
        const k = canvas.width / at.width;
        const { data } = canvas.getContext("2d")!.getImageData((cx! - at.left - 3) * k, (cy! - at.top - 3) * k, 6 * k, 6 * k);
        return data.filter((value, i) => i % 4 === 3 && value > 200).length / (data.length / 4);
      },
      [x, y],
    );
  /** The brightest pixel of the faint lamps, in the same spot. */
  const faint = () =>
    page.locator(".here .field").evaluate(
      (field, [cx, cy]) => {
        const canvas = field as HTMLCanvasElement;
        const at = canvas.getBoundingClientRect();
        const k = canvas.width / at.width;
        return Math.max(...canvas.getContext("2d")!.getImageData((cx! - at.left - 8) * k, (cy! - at.top - 8) * k, 16 * k, 16 * k).data.filter((_, i) => i % 4 === 3));
      },
      [x, y],
    );
  const [before, behind] = [await lit(), await faint()];
  expect(behind).toBeGreaterThan(10);
  expect(before).toBeGreaterThan(0.2);
  const finger = (type: string) =>
    page.evaluate(
      ([kind, clientX, clientY]) => {
        const touch = new Touch({ identifier: 1, target: document.body, clientX: clientX as number, clientY: clientY as number });
        const event = new TouchEvent(kind as string, { touches: kind === "touchend" ? [] : [touch], cancelable: true });
        dispatchEvent(event);
        return event.defaultPrevented;
      },
      [type, x, y],
    );
  if (isMobile) expect(await finger("touchstart")).toBe(false);
  else await page.mouse.move(x, y);
  await expect.poll(lit).toBe(0);
  await expect.poll(async () => Math.abs((await faint()) - behind)).toBeLessThanOrEqual(3); // the hole looks like the page around it (Fred, 27 Dec)
  if (isMobile) await finger("touchend");
  else await page.mouse.move(x, 5);
  await expect.poll(lit).toBeCloseTo(before, 1);
});

for (const [width, sharp] of [[320, 2], [390, 3], [402, 3], [430, 3], [820, 2], [1000, 1], [1440, 1], [1440, 2], [1920, 1.25]] as const) {
  test(`the plus is a perfect cross and the house is even at ${width}px, ${sharp}x`, async ({ browser, baseURL }) => {
    const context = await browser.newContext({ baseURL, viewport: { width, height: 900 }, deviceScaleFactor: sharp });
    const page = await context.newPage();
    await page.goto("/");
    await jumpTo(page, ".here", 200);
    await expect(page.locator(".here")).toHaveAttribute("data-lit");
    // The three shapes as rows of X and dots, one for each lamp.
    const shapes = await page.locator(".here .mark").evaluate((mark: HTMLCanvasElement) => {
      const { width: w, height: h } = mark;
      const { data } = mark.getContext("2d")!.getImageData(0, 0, w, h);
      const lit = (x: number, y: number) => data[(Math.floor(y) * w + Math.floor(x)) * 4 + 3]! > 128;
      // How wide a lamp is: the shortest run of lit pixels and the gap after it, along the first lit row with two lamps or more.
      let each = 0;
      for (let y = 0; y < h && !each; y++) {
        const starts: number[] = [];
        for (let x = 1; x < w; x++) if (lit(x, y) && !lit(x - 1, y)) starts.push(x);
        const gaps = starts.slice(1).map((x, i) => x - starts[i]!);
        if (gaps.length > 6) each = Math.min(...gaps);
      }
      const rows = Array.from({ length: Math.round(h / each) }, (_, row) => Array.from({ length: Math.round(w / each) }, (_, col) => lit((col + 0.5) * each, (row + 0.5) * each)));
      const used = rows[0]!.map((_, col) => rows.some((row) => row[col]));
      const found: string[][] = [];
      for (let col = 0; col < used.length; col++) {
        if (!used[col] || used[col - 1]) continue;
        let end = col;
        while (used[end]) end++;
        found.push(rows.filter((row) => row.some(Boolean)).map((row) => row.slice(col, end).map((on) => (on ? "X" : ".")).join("")));
      }
      return found;
    });
    expect(shapes).toHaveLength(3);
    const [bolt, plus, house] = shapes as [string[], string[], string[]];
    const mirrored = (shape: string[]) => shape.map((row) => [...row].reverse().join(""));
    const turned = (shape: string[]) => shape[0]!.split("").map((_, col) => shape.map((row) => row[col]).join(""));
    expect(plus).toEqual(mirrored(plus));
    expect(plus).toEqual(turned(plus)); // the same standing up as lying down
    expect(house).toEqual(mirrored(house));
    expect(bolt).toEqual(mirrored(bolt).reverse()); // the same upside down
    await context.close();
  });
}

test("on phones the Storm + Shelter mark is as wide as the bright part of the map beside it", async ({ page, isMobile }) => {
  test.skip(!isMobile, "computers have three pictures, each with room to spare");
  await page.goto("/");
  await jumpTo(page, ".here", 200);
  await expect(page.locator(".here")).toHaveAttribute("data-lit");
  const [half, land, mark] = await page.evaluate(() => {
    /** From the first to the last column that is at least half as bright as the brightest one. */
    const wide = (s: string) => {
      const canvas = document.querySelector<HTMLCanvasElement>(s)!;
      const { width, height } = canvas;
      const { data } = canvas.getContext("2d")!.getImageData(0, 0, width, height);
      const each = (width / canvas.offsetWidth) * 6; // six pixels at a time, or the gaps between the lamps would count
      const sums = Array.from({ length: Math.floor(canvas.offsetWidth / 6) }, (_, i) => {
        let sum = 0;
        for (let y = 0; y < height; y++) for (let x = Math.round(i * each); x < Math.round((i + 1) * each); x++) sum += data[(y * width + x) * 4 + 3]!;
        return sum;
      });
      const bright = sums.map((sum) => sum > Math.max(...sums) / 2);
      return (bright.lastIndexOf(true) - bright.indexOf(true) + 1) * 6;
    };
    return [document.querySelectorAll<HTMLElement>(".cell")[0]!.offsetWidth, wide(".map"), wide(".mark")] as const;
  });
  expect(Math.abs(half - page.viewportSize()!.width / 2)).toBeLessThanOrEqual(2); // half the screen each
  expect(mark / land).toBeGreaterThan(0.85);
  expect(mark / land).toBeLessThan(1.15);
});

test("the logos set off from Fred's first four as soon as they are seen", async ({ page }) => {
  expect(brands.slice(0, 4).map(({ name }) => name)).toEqual(["Autotrader", "Fender", "Amazon", "Urban Outfitters"]); // Fred, 27 Dec
  await page.goto("/");
  await expect(page.locator(".logos")).toHaveAttribute("tabindex", "0");
  await page.waitForTimeout(1500);
  const first = () => page.locator(".logos li").first().evaluate((li) => li.getBoundingClientRect().left - parseFloat(getComputedStyle(li.closest(".logos")!).paddingLeft));
  expect(await first()).toBe(0);
  await jumpTo(page, ".logos", 300);
  await expect.poll(first).toBeLessThan(0);
  expect(await first()).toBeGreaterThan(-60); // from the beginning, not from half way
});

test("every brand logo loads, and is read out once", async ({ page }) => {
  await page.goto("/");
  await jumpTo(page, ".logos", 300);
  const strip = page.locator(".logos");
  await expect(strip.locator("li:not([aria-hidden])")).toHaveCount(brands.length);
  await strip.locator("img").evaluateAll((found) => found.forEach((img) => ((img as HTMLImageElement).loading = "eager")));
  await expect.poll(() => strip.locator("img").evaluateAll((found) => (found as HTMLImageElement[]).filter((img) => !img.complete || !img.naturalWidth).length)).toBe(0);
});

for (const theme of ["dark", "light"] as const) {
  test(`the strip and the logos have no accessibility problems, ${theme}`, async ({ page }) => {
    await page.addInitScript((t) => localStorage.setItem("theme", t), theme);
    await page.goto("/");
    await jumpTo(page, ".here", 200);
    await expect(page.locator(".here")).toHaveAttribute("data-lit");
    const { violations } = await new AxeBuilder({ page }).include(".here").include("#logos").analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(", ")}`)).toEqual([]);
  });
}
