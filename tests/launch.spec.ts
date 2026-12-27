import { expect, test } from "@playwright/test";
import { site } from "../content/site";

test("search engines may list the site, under its own address", async ({ page, request }) => {
  const response = await page.goto("/");
  expect(response!.headers()["x-robots-tag"]).toBeUndefined();
  await expect(page.locator('meta[name="robots"]')).toHaveCount(0);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", site.url);
  const robots = await (await request.get("/robots.txt")).text();
  expect(robots).toContain("Allow: /");
  expect(robots).not.toContain("Disallow");
  expect(robots).toContain(`Sitemap: ${site.url}/sitemap.xml`);
  expect(await (await request.get("/sitemap.xml")).text()).toContain(`<loc>${site.url}</loc>`);
});

test("a shared link has a title, words and a picture, and the tab has an icon", async ({ page, request }) => {
  await page.goto("/");
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute("content", site.title);
  await expect(page.locator('meta[property="og:description"]')).toHaveAttribute("content", site.description);
  await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute("content", "summary_large_image");
  const picture = new URL((await page.locator('meta[property="og:image"]').getAttribute("content"))!);
  expect(picture.origin).toBe(site.url);
  const icons = await page.locator('link[rel="icon"], link[rel="apple-touch-icon"]').evaluateAll((all) => all.map((el) => el.getAttribute("href")!));
  expect(icons).toHaveLength(3);
  for (const address of [picture.pathname + picture.search, ...icons]) expect((await request.get(address)).status(), address).toBe(200);
});

test("links to the old site's pages still arrive somewhere", async ({ request }) => {
  for (const [page, to] of [["hmg", "/#work"], ["vote.wales", "/#work"], ["photography", "/"]]) {
    const response = await request.get(`/${page}`, { maxRedirects: 0 });
    expect([307, 308], page).toContain(response.status());
    expect(response.headers().location).toBe(to);
  }
});

test("nothing on the page depends on the old Framer site, and there is no CV link (Fred, 26 Dec)", async ({ page, request }) => {
  expect(await (await request.get("/")).text()).not.toContain("framer");
  await page.goto("/");
  await expect(page.getByRole("link", { name: /\bCV\b/ })).toHaveCount(0);
});
