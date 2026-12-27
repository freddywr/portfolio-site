import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { site } from "../content/site";
import { goTo } from "./helpers";

const LOST = "/no/such-page";
const settled = (page: Page) => expect(page.locator(".lost-dots")).toHaveAttribute("data-state", "still", { timeout: 15_000 });
/** How much of a patch round a point on the screen is covered by dots, 0 to 1. */
const ink = (page: Page, x: number, y: number) =>
  page.locator(".lost-dots").evaluate(
    (el, [cx, cy]) => {
      const canvas = el as HTMLCanvasElement;
      const k = canvas.width / canvas.clientWidth;
      const { data } = canvas.getContext("2d")!.getImageData((cx! - 12) * k, (cy! - 12) * k, 24 * k, 24 * k);
      let sum = 0;
      for (let i = 3; i < data.length; i += 4) sum += data[i]!;
      return sum / (data.length / 4) / 255;
    },
    [x, y],
  );
/** A point inside the thick left side of the 0. */
const onZero = (page: Page) => {
  const { width, height } = page.viewportSize()!;
  const margin = width > 600 ? 16 : 12;
  return { x: margin + (width - margin * 2 - 12) / 3 + 6 + (width > 600 ? 45 : 16), y: (height - 48) / 2 };
};

test("an address that doesn't exist says so, is kept off Google, and is clearly Fred's site", async ({ page }) => {
  const response = await page.goto(LOST);
  expect(response!.status()).toBe(404);
  await expect(page).toHaveTitle(`Page not found – ${site.name}`);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  await expect(page.locator('link[rel="canonical"]')).toHaveCount(0);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(`404: ${site.lost.line}`);
  await expect(page.locator(".head .name")).toContainText(site.name);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  await page.evaluate(() => scrollTo(0, 300)); // over the dots the name can't be read, so the header leaves with the page
  await expect(page.locator(".head .name")).not.toBeInViewport();
});

test("the links there lead back to the home page", async ({ page, isMobile }) => {
  await page.goto(LOST);
  await page.getByRole("link", { name: site.lost.home, exact: true }).click();
  await expect(page).toHaveURL("/#top");
  await expect(page.locator(".film").first()).toBeVisible();
  await page.goto(LOST);
  await goTo(page, "Work", isMobile);
  await expect(page).toHaveURL("/#work");
  await expect(page.locator("#work")).toBeInViewport();
  await page.goto(LOST);
  await goTo(page, "Index", isMobile);
  await expect(page.getByRole("dialog", { name: "Index" })).toBeVisible();
});

test("the dots make way for the mouse or a finger, and come back", async ({ page, isMobile }) => {
  await page.goto(LOST);
  await settled(page);
  const { x, y } = onZero(page);
  const before = await ink(page, x, y);
  expect(before).toBeGreaterThan(0.4);
  const finger = (type: string) =>
    page.evaluate(
      ([kind, clientX, clientY]) => {
        const touch = new Touch({ identifier: 1, target: document.body, clientX: clientX as number, clientY: clientY as number });
        dispatchEvent(new TouchEvent(kind as string, { touches: kind === "touchend" ? [] : [touch] }));
      },
      [type, x, y],
    );
  if (isMobile) await finger("touchstart");
  else await page.mouse.move(x, y);
  await expect.poll(() => ink(page, x, y)).toBeLessThan(0.02);
  if (isMobile) await finger("touchend");
  else await page.mouse.move(5, 5);
  await expect.poll(() => ink(page, x, y)).toBeGreaterThan(before - 0.02);
  await settled(page); // and then it rests, so it costs nothing
});

test("with reduced motion the 404 stands still", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(LOST);
  await settled(page);
  const { x, y } = onZero(page);
  const before = await ink(page, x, y);
  expect(before).toBeGreaterThan(0.4);
  await page.mouse.move(x, y);
  await page.waitForTimeout(300);
  expect(await ink(page, x, y)).toBe(before);
});

for (const theme of ["dark", "light"])
  test(`the page is accessible in ${theme} mode`, async ({ page }) => {
    await page.addInitScript((value) => localStorage.setItem("theme", value), theme);
    await page.goto(LOST);
    await settled(page);
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  });
