/**
 * Movement for the home page films.
 *
 * - Films are sticky screens, so the next one pushes up over the last.
 * - A film taller than the screen starts at its top. The rest of its picture scrolls through before the next film arrives.
 * - Any scroll, swipe or arrow key on a film moves exactly one film. You never land halfway.
 * - After 6 seconds, or the film's own `hold`, the page glides on by itself. It stops at the last film, and from there scrolling is normal.
 * - Only the film on screen plays. The next loop downloads quietly behind it.
 * - With reduced motion nothing glides or plays. With data saver on, the stills stay.
 *
 * Returns `stop`, which undoes everything for when the page is left, and `wait`, which holds the films still while one plays in the player.
 */

import { loadClip } from "./Clip";
import { isRising } from "./pageTop";

/** `holds` is how long each film stays, in seconds. */
export function startReel(reel: HTMLElement, holds: number[]): { stop: () => void; wait: (waiting: boolean) => void } {
  const films = [...reel.querySelectorAll<HTMLElement>(".film")];
  const bars = [...reel.querySelectorAll<HTMLElement>(".bar i")];
  const hud = reel.querySelector<HTMLElement>(".hud");
  const count = reel.querySelector<HTMLElement>(".count");
  const hint = reel.querySelector<HTMLElement>(".hint");
  const firstFilm = films[0];
  if (!firstFilm || !hud || !count || !hint) return { stop: () => {}, wait: () => {} };

  const lastIndex = films.length - 1;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData ?? false;
  const videos = films.map((film) => film.querySelector("video"));
  const frames = films.map((film) => film.querySelector<HTMLElement>(".frame"));
  const rests = [...reel.querySelectorAll<HTMLElement>(".film-rest")];

  let current = -1;
  let holdTimer = 0;
  let settleTimer = 0;
  let paintFrame = 0;
  let glideFrame = 0;
  let gliding = false;
  let pastFilms = false;
  let waiting = false; // a film is playing in the player, over the page

  const screen = () => firstFilm.offsetHeight;
  const start = () => reel.getBoundingClientRect().top + scrollY;
  /** How far past the screen film i's picture runs. */
  const extra = (i: number) => rests[i]?.offsetHeight ?? 0;
  /** Where film i rests, measured from the top of the reel. */
  const stop = (i: number) => {
    let top = 0;
    for (let film = 0; film < i; film++) top += screen() + extra(film);
    return top;
  };
  /** Which film the page is on: 0, 1, 2. A fraction means it is between two. */
  const position = () => {
    const y = scrollY - start();
    let i = 0;
    while (i < lastIndex && y >= stop(i + 1)) i++;
    return i + (y - stop(i)) / (screen() + extra(i));
  };
  const lastStop = () => start() + stop(lastIndex);
  const menuOpen = () => document.querySelector("dialog[open]") !== null;

  // The bar and the director share a centre line, which depends on how tall the titles are.
  const measure = () => {
    const height = (film: HTMLElement) => `${film.querySelector<HTMLElement>(".titles")?.offsetHeight ?? 0}px`;
    films.forEach((film) => film.style.setProperty("--titles", height(film)));
    hud.style.setProperty("--titles", height(films[Math.max(current, 0)] ?? firstFilm));
  };

  // ---- video -------------------------------------------------------------------------------------
  let refused = false; // the browser won't start films by itself
  const playCurrent = () => {
    if (reduced || saveData) return;
    const hidden = document.hidden || pastFilms || waiting;
    videos.forEach((video, i) => {
      if (!video) return;
      if (i !== current || hidden) return video.pause();
      loadClip(video);
      // "playing" fades the loop in only once it is really playing, so the still covers a slow connection.
      // It can be refused (an iPhone in Low Power Mode does that): onTouch below asks again.
      video.play().then(
        () => video.classList.add("playing"),
        (error: DOMException) => {
          if (error.name === "NotAllowedError") refused = true;
        },
      );
    });
    if (document.readyState === "complete") loadClip(videos[current + 1]);
  };

  if (saveData) {
    // The opening film started from the page itself. Drop it: the still stays.
    videos[0]?.replaceChildren();
    videos[0]?.load();
  }

  // On a weak signal the other films' stills would hold up the opening film, so CSS keeps them out until it moves
  // (hidden lazy pictures aren't fetched). Any touch, scroll or key brings them in at once, and so does 5 seconds.
  const bringStills = () => {
    reel.dataset.stills = "";
  };
  const opening = videos[0];
  if (reduced || saveData || !opening || opening.currentTime > 0) bringStills();
  const stillsTimer = window.setTimeout(bringStills, 5000);

  // ---- which film is showing ---------------------------------------------------------------------
  const show = (index: number) => {
    if (index === current) return;
    current = index;
    measure();
    films.forEach((film, i) => {
      film.classList.toggle("on", i === index);
      if (i === index) film.removeAttribute("aria-hidden");
      else film.setAttribute("aria-hidden", "true");
      film.querySelector(".film-open")?.toggleAttribute("inert", i !== index);
    });
    count.textContent = `Film ${index + 1} of ${films.length}`;
    startBar();
    hold();
    playCurrent();
  };

  const startBar = () => {
    bars.forEach((bar, i) => {
      bar.classList.remove("on");
      bar.classList.toggle("done", i < current || (reduced && i === current));
    });
    void reel.offsetWidth; // restarts the bar's animation
    if (!reduced) bars[current]?.classList.add("on");
  };

  /** While a film plays in the player its loop stops, and so does the countdown. Both start afresh when it closes. */
  const wait = (now: boolean) => {
    if (now === waiting) return;
    waiting = now;
    const loop = videos[current];
    if (waiting) clearTimeout(holdTimer);
    else {
      if (loop) loop.currentTime = 0;
      startBar();
      hold();
    }
    playCurrent();
  };

  const hold = (ms = (holds[current] ?? 6) * 1000) => {
    clearTimeout(holdTimer);
    if (!reduced && !waiting && current < lastIndex) holdTimer = window.setTimeout(advance, ms);
  };
  const advance = () => {
    const resting = Math.abs(position() - current) < 0.02;
    // Someone on the keyboard may be about to open this film: don't take it away from them.
    const chosen = films[current]?.querySelector(".film-open:focus-visible");
    if (document.hidden || menuOpen() || !resting || chosen) return hold(800);
    glideTo(current + 1, 1000);
  };

  // ---- moving ------------------------------------------------------------------------------------
  function glideTo(index: number, ms = 750) {
    glide(start() + stop(Math.max(0, Math.min(lastIndex, index))), ms);
  }
  function glide(to: number, ms: number) {
    const from = scrollY;
    cancelAnimationFrame(glideFrame);
    if (reduced || Math.abs(to - from) < 1) {
      gliding = false;
      return scrollTo(0, to);
    }
    const began = performance.now();
    const ease = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
    gliding = true;
    const step = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - began) / ms));
      scrollTo(0, from + (to - from) * ease(t));
      if (t < 1) glideFrame = requestAnimationFrame(step);
      else gliding = false;
    };
    glideFrame = requestAnimationFrame(step);
  }

  const paint = () => {
    paintFrame = 0;
    const pos = Math.max(0, position());
    const y = scrollY - start();
    const between = (from: number, length: number) => (length > 0 ? Math.min(1, Math.max(0, (y - from) / length)) : 0);
    // First the rest of the picture scrolls through, then the next film covers it.
    const covered = films.map((_, i) => between(stop(i) + extra(i), screen()));
    const shifts = films.map((film, i) => between(stop(i), extra(i)) * ((frames[i]?.offsetHeight ?? 0) - film.offsetHeight));
    films.forEach((film, i) => {
      const leaving = i < lastIndex ? (covered[i] ?? 0) : 0;
      const arrived = i ? (covered[i - 1] ?? 0) : 1;
      const shift = shifts[i] ?? 0;
      const frame = frames[i];
      if (frame) frame.style.transform = shift ? `translateY(${-shift}px)` : "";
      // The top shading only builds as a film arrives, so no dark band rides up with it.
      film.style.setProperty("--in", (arrived ** 3).toFixed(3));
      film.style.transform = leaving ? `translateY(${-30 * leaving}%)` : "";
      film.style.visibility = leaving >= 1 ? "hidden" : "";
      // Dimmed as one picture: dimming the still and the loop separately would let the still show through.
      const media = film.querySelector<HTMLElement>(".media");
      if (media) media.style.opacity = leaving ? String(1 - 0.65 * leaving) : "";
    });
    show(Math.min(lastIndex, Math.round(pos)));
    if (pos >= films.length !== pastFilms) {
      pastFilms = !pastFilms;
      playCurrent();
    }
  };

  /** Should this gesture turn a page (true), or be left to the browser (false)? */
  let turned = false; // this gesture has already moved a film
  const takesOver = (direction: number, event: Event) => {
    if (menuOpen()) return false;
    if (scrollY > lastStop() + 2 && !gliding) return false;
    const pos = position();
    const offTheEnd = (direction > 0 && pos >= lastIndex - 0.01) || (direction < 0 && pos <= 0.01);
    if (offTheEnd && !turned && !gliding) return false;
    if (event.cancelable) event.preventDefault();
    return true;
  };
  const turn = (direction: number) => glideTo(Math.round(position()) + direction);

  // Trackpads keep sending a fading tail of events after a flick. Those are swallowed, so one flick is one film.
  let lastWheel = 0;
  let lastSize = 0;
  const onWheel = (event: WheelEvent) => {
    if (event.ctrlKey || !event.deltaY) return;
    const now = event.timeStamp; // when the wheel moved, not when a busy page got round to it
    const size = Math.abs(event.deltaY);
    const gap = now - lastWheel;
    // A slow computer can leave gaps in the tail too. What gives a tail away is that it keeps shrinking.
    const fresh = gap > 600 || (gap > 180 && size >= lastSize) || size > lastSize * 1.6 + 4;
    lastWheel = now;
    lastSize = size;
    if (fresh) turned = false;
    const direction = Math.sign(event.deltaY);
    if (!takesOver(direction, event) || gliding || !fresh) return;
    turned = true;
    turn(direction);
  };

  let touchY: number | null = null;
  const onTouchStart = (event: TouchEvent) => {
    touchY = event.touches.length === 1 ? (event.touches[0]?.clientY ?? null) : null;
    turned = false;
  };
  const onTouchMove = (event: TouchEvent) => {
    const y = event.touches[0]?.clientY;
    if (touchY === null || y === undefined || y === touchY) {
      // The film has already turned: hold the page still until the finger lifts.
      if (turned && event.cancelable) event.preventDefault();
      return;
    }
    const moved = touchY - y;
    if (!takesOver(Math.sign(moved), event) || gliding || Math.abs(moved) <= 8) return;
    turned = true;
    touchY = null;
    turn(Math.sign(moved));
  };

  const onKey = (event: KeyboardEvent) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const target = event.target instanceof Element ? event.target : null;
    if (target?.closest("input,textarea,select")) return;
    if (event.key === " " && target?.closest("button,[role=switch]")) return; // space presses the button
    const keys: Record<string, number> = { ArrowDown: 1, PageDown: 1, " ": event.shiftKey ? -1 : 1, ArrowUp: -1, PageUp: -1 };
    const direction = keys[event.key];
    if (!direction) return;
    turned = false;
    if (takesOver(direction, event) && !gliding) turn(direction);
  };

  // If something else leaves the page between two films (dragging the scrollbar, say), glide to the nearest.
  // The footer's arrow takes the page all the way up by itself (pageTop.ts), so that is left alone.
  const settle = () => {
    const pos = position();
    if (!gliding && !isRising() && scrollY <= lastStop() + 2 && Math.abs(pos - Math.round(pos)) > 0.005) glideTo(Math.round(pos), 450);
  };

  const requestPaint = () => {
    if (!paintFrame) paintFrame = requestAnimationFrame(paint);
  };
  const onScroll = () => {
    requestPaint();
    clearTimeout(settleTimer);
    if (!gliding) settleTimer = window.setTimeout(settle, 160);
  };
  const onResize = () => {
    measure();
    requestPaint();
  };
  const onHint = () => {
    if (current < lastIndex) return glideTo(current + 1);
    const next = reel.nextElementSibling;
    if (!next) return;
    // Our own glide, not the browser's smooth scroll: on a slow computer `settle` cut that short and pulled the page back.
    clearTimeout(settleTimer);
    glide(next.getBoundingClientRect().top + scrollY - parseFloat(getComputedStyle(next).scrollMarginTop), 750);
  };

  const events = new AbortController();
  const { signal } = events;
  addEventListener("wheel", onWheel, { passive: false, signal });
  addEventListener("touchstart", onTouchStart, { passive: true, signal });
  addEventListener("touchmove", onTouchMove, { passive: false, signal });
  addEventListener("keydown", onKey, { signal });
  addEventListener("scroll", onScroll, { passive: true, signal });
  addEventListener("resize", onResize, { signal });
  addEventListener("load", playCurrent, { signal });
  addEventListener("pageshow", playCurrent, { signal }); // coming back with the browser's back button
  // A browser that won't start films by itself usually will once the visitor touches the page. It may only let go of the
  // films that are asked to play during that touch, so ask all of them: a swipe is about to bring in the next one.
  const onTouch = () => {
    if (refused) {
      refused = false;
      for (const video of videos) {
        video?.play().catch(() => {});
        video?.pause();
      }
    }
    if (videos[current]?.paused) playCurrent();
  };
  for (const type of ["touchend", "click", "keydown"]) addEventListener(type, onTouch, { passive: true, signal });
  for (const type of ["touchstart", "wheel", "scroll", "keydown", "pointerdown"]) addEventListener(type, bringStills, { passive: true, signal });
  opening?.addEventListener("playing", bringStills, { signal });
  document.addEventListener("visibilitychange", playCurrent, { signal });
  hint.addEventListener("click", onHint, { signal });
  void document.fonts.ready.then(measure);
  paint();

  return {
    wait,
    stop: () => {
      events.abort();
      clearTimeout(holdTimer);
      clearTimeout(settleTimer);
      clearTimeout(stillsTimer);
      cancelAnimationFrame(paintFrame);
      cancelAnimationFrame(glideFrame);
      videos.forEach((video) => video?.pause());
    },
  };
}
