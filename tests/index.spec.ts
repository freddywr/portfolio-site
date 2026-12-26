import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { credits } from "../content/credits";
import { work } from "../content/work";
import { goTo, open } from "./helpers";

test("every film named in the Index is on the Work wall and can be played", () => {
  const watchable = credits.filter(({ film }) => film).map(({ film }) => work.find(({ slug }) => slug === film)?.vimeo);
  expect(watchable.length).toBeGreaterThan(0);
  expect(watchable).not.toContain(undefined);
});

test("Index opens over the page with every credit, and Escape, the cross and the back button all close it", async ({ page, isMobile }) => {
  await open(page);
  const index = page.getByRole("dialog", { name: "Index" });
  const closings = [() => page.keyboard.press("Escape"), () => index.getByRole("button", { name: "Close index" }).click(), () => page.goBack()];
  for (const close of closings) {
    await goTo(page, "Index", isMobile);
    await expect(index).toBeVisible();
    await expect(index.locator("tbody tr")).toHaveCount(credits.length);
    await expect(page).toHaveURL(/#index$/);
    await close();
    await expect(index).toBeHidden();
    await expect(page).not.toHaveURL(/#index$/);
  }
  expect(await page.evaluate(() => scrollY)).toBe(0); // the page behind never moved
});

test("a link straight to the Index opens it", async ({ page }) => {
  await page.goto("/#index");
  await expect(page.getByRole("dialog", { name: "Index" })).toBeVisible();
});

test("a credit with a film plays it over the Index, from anywhere on its row", async ({ page }) => {
  await page.route(/vimeo/, (route) => route.abort());
  await page.goto("/#index");
  const index = page.getByRole("dialog", { name: "Index" });
  await expect(index.locator("tbody button")).toHaveCount(credits.filter(({ film }) => film).length);
  const { brand, title, film } = credits.find((credit) => credit.film)!;
  const row = index.locator("tr", { hasText: title }).first();
  const { x, y, height } = (await row.boundingBox())!;
  await page.mouse.click(x + 70, y + height / 2);
  const project = work.find(({ slug }) => slug === film)!;
  const player = page.getByRole("dialog", { name: `${project.title}, ${project.client}` });
  await expect(player).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(player).toBeHidden();
  await expect(index).toBeVisible();
  await expect(index.getByRole("button", { name: `Play ${title}, ${brand}` })).toBeFocused();
});

for (const width of [320, 390, 800, 1440]) {
  test(`nothing in the Index is cut off at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/#index");
    await expect(page.locator(".index")).toBeVisible();
    const found = await page.locator(".index").evaluate((index) => ({
      sideways: index.scrollWidth - index.clientWidth,
      cutOff: [...index.querySelectorAll("tbody td")].filter((cell) => cell.scrollWidth > cell.clientWidth + 1).map((cell) => cell.textContent),
      // Cells in one row must not run into each other.
      overlaps: [...index.querySelectorAll("tbody tr")].filter((row) => {
        const cells = [...row.children].filter((cell) => cell.textContent).map((cell) => cell.getBoundingClientRect());
        return cells.some((a, i) => cells.slice(i + 1).some((b) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1));
      }).length,
    }));
    expect(found).toEqual({ sideways: 0, cutOff: [], overlaps: 0 });
  });
}

for (const width of [800, 1440]) {
  test(`every heading in the Index sits over its own column at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/#index");
    const lefts = (row: string) => page.locator(`.index ${row}`).first().evaluate((el) => [...el.children].slice(0, 5).map((cell) => Math.round(cell.getBoundingClientRect().left)));
    expect(await lefts("thead tr")).toEqual(await lefts("tbody tr"));
  });
}

test("the Index has no accessibility problems", async ({ page }) => {
  await page.goto("/#index");
  await expect(page.locator(".index")).toHaveCSS("opacity", "1");
  const { violations } = await new AxeBuilder({ page }).include(".index").analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(", ")}`)).toEqual([]);
});
