import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { work } from "../content/work";

const first = work.find((project) => project.vimeo && project.still)!;
const { vimeo: link } = first;

// Vimeo is stood in for by a page that speaks the same messages as its player SDK, so this checks our side only.
// It plays a 60 second film ten times too fast, and `autoplay: false` acts like a browser that refuses until someone presses Play.
const vimeo = (allowed: boolean) => `<body style="margin:0;background:#357"><script>
  let allowed = ${allowed}, time = 0, playing = false, muted = false, heard = new Set();
  const say = (message) => parent.postMessage(message, "*");
  const tell = (event, data = {}) => heard.has(event) && say({ event, data: { seconds: time, duration: 60, percent: time / 60, ...data } });
  const play = () => { playing = true; tell("play"); tell("playing"); };
  addEventListener("message", ({ data: { method, value } }) => {
    if (method === "addEventListener") return heard.add(value);
    if (method === "play") { if (!allowed) return allowed = true; if (time >= 60) time = 0; play(); }
    if (method === "pause") { playing = false; tell("pause"); }
    if (method === "setCurrentTime") { time = value; tell("seeked"); tell("timeupdate"); }
    if (method === "setMuted") { muted = value; tell("volumechange", { volume: 1, muted }); }
    say({ method, value: { getDuration: 60, getMuted: muted }[method] ?? value });
  });
  setInterval(() => {
    if (!playing) return;
    time = Math.min(60, time + 1);
    tell("timeupdate");
    if (time === 60) { playing = false; tell("ended"); }
  }, 100);
  setTimeout(() => say({ event: "ready" }), 200);
</script>`;

/** Opens the first film that has a link, or the one asked for. */
async function open(page: Page, { autoplay = true, blocked = false, project = first } = {}) {
  const { title, client } = project;
  await page.route("https://*.vimeocdn.com/**", (route) => route.abort());
  await page.route("https://player.vimeo.com/**", (route) => (blocked ? route.abort() : route.fulfill({ contentType: "text/html", body: vimeo(autoplay) })));
  await page.goto("/");
  const tile = page.getByRole("button", { name: `${title} ${client}` });
  await tile.press("Enter");
  const player = page.getByRole("dialog", { name: `${title}, ${client}` });
  return { tile, player, button: (name: string) => player.getByRole("button", { name, exact: true }), slider: player.getByRole("slider") };
}

test("a film starts by itself, and our buttons play, pause and mute it", async ({ page }) => {
  const { player, button, slider } = await open(page);
  await expect(button("Pause")).toBeVisible();
  await expect(player.locator(".stage")).toBeFocused(); // no button lit up on arrival
  await expect(player.locator(".big-play")).not.toHaveClass(/on/);
  await expect(player.locator(".poster")).toHaveClass(/gone/);
  await expect(slider).toHaveAttribute("aria-valuetext", /0:0[1-9] of 1:00/);
  await page.keyboard.press("Space");
  await expect(button("Play")).toBeVisible();
  await player.locator(".glasspane").click(); // pressing the picture does the same
  await expect(button("Pause")).toBeVisible();
  await button("Mute").click();
  await expect(button("Unmute")).toBeVisible();
});

test("a film is ready and waiting once a mouse rests on its tile, but makes no sound", async ({ page, isMobile }) => {
  test.skip(isMobile, "phones have no mouse");
  const asked: string[] = [];
  await page.route("https://*.vimeocdn.com/**", (route) => route.abort());
  await page.route("https://player.vimeo.com/**", (route) => {
    asked.push(route.request().url());
    return route.fulfill({ contentType: "text/html", body: vimeo(true) });
  });
  await page.goto("/");
  await page.waitForTimeout(500);
  expect(asked).toEqual([]); // nothing on page load
  const tile = page.getByRole("button", { name: `${first.title} ${first.client}` });
  await tile.hover();
  await expect.poll(() => asked.length).toBe(1);
  await page.waitForTimeout(500);
  await expect(page.locator(".player")).toBeHidden();
  await expect(page.locator(".player .poster")).toHaveCount(0);
  await tile.click();
  await expect(page.locator(".poster")).toHaveClass(/gone/);
  expect(asked).toHaveLength(1); // the same one, not a second copy
});

test("the progress line jumps by key and by pointer", async ({ page }) => {
  const { button, slider } = await open(page);
  await button("Pause").click();
  await expect(button("Play")).toBeVisible();
  const seconds = async () => Number(await slider.inputValue());
  const before = await seconds();
  await page.keyboard.press("ArrowRight");
  await expect.poll(seconds).toBeCloseTo(before + 5, 0);
  const line = (await slider.boundingBox())!;
  await page.mouse.click(line.x + line.width / 2, line.y + line.height / 2);
  await expect.poll(seconds).toBeCloseTo(30, 0);
  await page.waitForTimeout(300); // Vimeo's answer must not pull it back
  expect(await seconds()).toBeCloseTo(30, 0);
});

test("if the browser won't start a film, the still stays and the button says Play", async ({ page }) => {
  const { player, button } = await open(page, { autoplay: false });
  await expect(button("Play")).toBeVisible();
  await expect(player.locator(".poster")).not.toHaveClass(/gone/);
  await expect(player.locator(".big-play")).toHaveCSS("opacity", "1");
  await player.locator(".screen").click();
  await expect(player.locator(".poster")).toHaveClass(/gone/);
  await expect(player.locator(".big-play")).toHaveCSS("opacity", "0");
});

test("the still comes back at the end, and Play starts again", async ({ page }) => {
  const { player, button, slider } = await open(page);
  await expect(button("Pause")).toBeVisible();
  await slider.press("End");
  await expect(button("Play")).toBeVisible();
  await expect(player.locator(".poster")).not.toHaveClass(/gone/);
  await button("Play").click();
  await expect(player.locator(".poster")).toHaveClass(/gone/);
});

test("Escape and the cross both stop the film and hand focus back to its tile", async ({ page }) => {
  const { tile, player, button } = await open(page);
  await expect(button("Pause")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator(".player iframe")).toHaveCount(0);
  await expect(tile).toBeFocused();
  await tile.press("Enter");
  await expect(player).toBeVisible();
  await button("Close film").click();
  await expect(page.locator(".player iframe")).toHaveCount(0);
  await expect(tile).toBeFocused();
});

test("full screen keeps our controls, and they slip away while the film plays", async ({ page }) => {
  const { player, button } = await open(page);
  await expect(button("Pause")).toBeVisible();
  await button("Full screen").click();
  await expect(player.locator(".stage")).toHaveClass(/full/);
  await expect(player.locator(".stage")).toHaveClass(/idle/, { timeout: 4000 });
  await page.keyboard.press("Tab");
  await expect(player.locator(".stage")).not.toHaveClass(/idle/);
  await button("Exit full screen").click();
  await expect(player.locator(".stage")).not.toHaveClass(/full/);
  await expect(button("Close film")).toBeVisible();
});

test("if Vimeo can't be reached, it says so and links to the film", async ({ page }) => {
  await page.clock.install();
  const { player } = await open(page, { blocked: true });
  await page.clock.fastForward(12_500);
  await expect(player.getByRole("link", { name: "Watch on Vimeo" })).toHaveAttribute("href", link!);
});

for (const theme of ["dark", "light"]) {
  test(`the player has no accessibility problems, ${theme}`, async ({ page }) => {
    await page.addInitScript((t) => localStorage.setItem("theme", t), theme);
    const { button } = await open(page);
    await expect(button("Pause")).toBeVisible();
    await page.waitForTimeout(500); // let it fade in
    const { violations } = await new AxeBuilder({ page }).include(".player").exclude("iframe").analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(", ")}`)).toEqual([]);
  });
}

for (const [width, height] of [[320, 568], [390, 844], [844, 390], [1000, 700], [1440, 900]] as const) {
  test(`the player lines up at ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    const { button } = await open(page);
    await expect(button("Pause")).toBeVisible();
    const m = await page.evaluate(() => {
      const box = (s: string) => document.querySelector(`.player ${s}`)!.getBoundingClientRect();
      const [name, screen, cross, play, full] = [".film-name", ".screen", ".menu-close", ".c-play", ".c-full"].map(box);
      return {
        margin: parseFloat(getComputedStyle(document.querySelector(".stage")!).paddingLeft),
        left: play!.left, right: innerWidth - full!.right,
        overlap: Math.max(name!.bottom - screen!.top, screen!.bottom - play!.top),
        crossGap: cross!.left - Math.max(...[...document.querySelectorAll(".film-name span")].map((s) => s.getBoundingClientRect().right)),
        tall: innerHeight - full!.bottom, screen: screen!.height, gap: play!.top - screen!.bottom,
      };
    });
    expect(Math.abs(m.left - m.margin)).toBeLessThan(1);
    expect(Math.abs(m.right - m.margin)).toBeLessThan(1);
    expect(m.overlap).toBeLessThanOrEqual(0);
    expect(m.crossGap).toBeGreaterThanOrEqual(0);
    expect(m.tall).toBeGreaterThan(0);
    if (width <= 600) expect(m.gap).toBeLessThan(64); // phones: the controls stay with the film
    else expect(m.screen).toBeGreaterThan(height * 0.55);
  });
}

test("a square film fills the width of an upright phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const { player, button } = await open(page, { project: work.find((project) => project.shape === 1)! });
  await expect(button("Pause")).toBeVisible();
  const [screen, full] = [(await player.locator(".screen").boundingBox())!, (await button("Full screen").boundingBox())!];
  expect(screen.height).toBeCloseTo(screen.width, 0);
  expect(full.y).toBeGreaterThan(screen.y + screen.height);
  expect(full.y + full.height).toBeLessThan(844);
});
