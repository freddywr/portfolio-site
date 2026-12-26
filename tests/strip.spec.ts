import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { brands, site } from "../content/site";
import { ink, jumpTo } from "./helpers";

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

test("the clock shows the time in London and ticks, but not on phones", async ({ page, isMobile }) => {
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
