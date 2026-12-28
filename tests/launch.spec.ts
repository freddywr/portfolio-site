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

test("every page and film carries the safety headers, and films are still kept for a year (Fred, 28 Dec)", async ({ page, request }) => {
  await page.goto("/");
  const film = await page.locator('video source[src*="/films/"][src*="v="], video[src*="/films/"][src*="v="]').first().getAttribute("src");
  for (const address of ["/", "/no-such-page", film!]) {
    const headers = (await request.get(address)).headers();
    expect(headers["x-content-type-options"], address).toBe("nosniff");
    expect(headers["referrer-policy"], address).toBe("strict-origin-when-cross-origin");
    expect(headers["content-security-policy"], address).toBe("frame-ancestors 'self'");
    if (address === film) expect(headers["cache-control"]).toBe("public, max-age=31536000, immutable");
  }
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

test("a shared link also has the F building itself from falling dots, for Apple Messages (Fred, 27 Dec)", async ({ page, request }) => {
  await page.goto("/");
  const tag = (name: string) => page.locator(`meta[property="${name}"]`);
  await expect(tag("og:video")).toHaveCount(1);
  const clip = new URL((await tag("og:video").getAttribute("content"))!);
  expect(clip.origin).toBe(site.url);
  await expect(tag("og:video:type")).toHaveAttribute("content", "video/mp4");
  const answer = await request.get(clip.pathname + clip.search);
  expect(answer.status()).toBe(200);
  expect(answer.headers()["content-type"]).toBe("video/mp4");
  // It fills the same space as the picture, and plays in the browser.
  const shape = await page.evaluate(async (src) => {
    const video = Object.assign(document.createElement("video"), { src, muted: true });
    await video.play();
    return [video.videoWidth, video.videoHeight];
  }, clip.pathname + clip.search);
  expect(shape).toEqual([1200, 630]);
  for (const [i, side] of ["width", "height"].entries()) {
    await expect(tag(`og:video:${side}`)).toHaveAttribute("content", String(shape[i]));
    await expect(tag(`og:image:${side}`)).toHaveAttribute("content", String(shape[i]));
  }
  // The visitor never downloads it: it is only for the preview.
  await expect(page.locator('video source[src*="/share/"], video[src*="/share/"]')).toHaveCount(0);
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
