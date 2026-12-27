/**
 * The lozenges at the foot of the page, using the Matter physics library.
 *
 * - They fall in the first time the footer comes into view, and then stay where they are (Fred, 27 Dec).
 * - They land on the letters of the title, whose baseline is the floor.
 * - Each can be held, pulled and thrown. A double click opens it.
 * - Throw the arrow up, however hard, and it leaves through the top and takes the page with it. Clicking it does nothing (Fred, 27 Dec).
 *
 * They are real links and buttons, so the keyboard works as usual. Only loaded when the footer is near, and never with reduced motion.
 */

import Matter, { type Body as MatterBody, type Constraint as Grip, type Engine as MatterEngine } from "matter-js";
import { toTop } from "./pageTop";

const { Engine, Bodies, Body, Composite, Constraint, Sleeping } = Matter;

/** Fixed steps, so everything falls at the same speed on 60Hz and 120Hz screens. */
const STEP = 1000 / 120;
const FASTEST = 38;

/** How one lozenge behaves. In the same order as the elements in the pit. */
export type Lozenge = {
  /** What a double click does, shown after the first click. */
  hint?: string;
  /** Thrown up, it takes the page back to the top. That is the only way: a click does nothing. */
  flies?: boolean;
};
type Loose = { body: MatterBody; el: HTMLElement; lozenge: Lozenge; inside: boolean; held: boolean; thrown: boolean };
type Solid = { letter: string; left: number; right: number; top: number; base: number };
type Pit = { box: HTMLElement; title: HTMLElement; small: HTMLElement; lozenges: Lozenge[]; say: (text: string) => void };

/** `title` and the `small` line beside it are solid. Returns a way to stop. */
export function startPit({ box, title, small, lozenges, say }: Pit) {
  const els = lozenges.map((_, i) => box.children[i] as HTMLElement);
  const events = new AbortController();
  const { signal } = events;
  let engine: MatterEngine;
  let items: Loose[] = [];
  let width = 0;
  let floor = 0;
  let frame = 0;
  let last = 0;
  let onScreen = false;
  let fallen = false;

  function build() {
    width = box.clientWidth;
    const at = box.getBoundingClientRect();
    const letters = lettersOf(title);
    floor = (letters[0]?.base ?? at.bottom) - at.top;
    engine = Engine.create({ gravity: { x: 0, y: 1, scale: 0.0016 }, enableSleeping: true });

    const thick = 400;
    const roof = -floor - 600; // they fall in from above; once in, `keepIn` stops them leaving
    const wall = (x: number, y: number, w: number, h: number) => Bodies.rectangle(x, y, w, h, { isStatic: true, friction: 0.6, restitution: 0.2 });
    const solids = [
      wall(width / 2, floor + thick / 2, width + 2 * thick, thick),
      wall(-thick / 2, (floor + roof) / 2, thick, floor - roof + thick),
      wall(width + thick / 2, (floor + roof) / 2, thick, floor - roof + thick),
    ];
    // The small line is solid too, so nothing comes to rest over it.
    const line = small.getBoundingClientRect();
    for (const { letter, left, right, top, base } of [...letters, { letter: "", left: line.left - 8, right: line.right + 40, top: line.top - 8, base: floor + at.top }]) {
      const [w, h, x] = [right - left, base - top, (left + right) / 2 - at.left];
      const feel = { isStatic: true, friction: 0.5, restitution: 0.25 };
      if (letter === "A") {
        const a = Bodies.trapezoid(x, floor - h / 2, w, h, 0.62, feel);
        Body.setPosition(a, { x, y: a.position.y + floor - a.bounds.max.y });
        solids.push(a);
      } else solids.push(Bodies.rectangle(x, floor - h / 2, w, h, { ...feel, chamfer: { radius: "GOSU".includes(letter || "-") ? w * 0.28 : 1 } }));
    }

    items = els.map((el, i) => {
      const [w, h] = [el.offsetWidth, el.offsetHeight];
      const x = w / 2 + 10 + Math.random() * Math.max(0, width - w - 20);
      const body = Bodies.rectangle(x, -80 - i * 110, w, h, {
        restitution: 0.35, friction: 0.35, frictionAir: 0.012, density: 0.0012, angle: (Math.random() - 0.5) * 0.7,
      });
      return { body, el, lozenge: lozenges[i]!, inside: false, held: false, thrown: false };
    });
    Composite.add(engine.world, [...solids, ...items.map(({ body }) => body)]);
    // A new width moves the letters. They have fallen once already, so all of it happens unseen.
    if (fallen) for (let i = 0; i < 900; i++) move();
    draw();
  }
  const move = () => {
    Engine.update(engine, STEP);
    items.forEach(keepIn);
  };

  /** `speed` is in pixels a millisecond. */
  function launch(item: Loose, speed: number) {
    item.thrown = false;
    Body.setVelocity(item.body, { x: 0, y: 0 });
    flyOff(item.el, speed);
  }

  function keepIn(item: Loose) {
    const { body } = item;
    const { x, y } = body.position;
    if (y > 40) item.inside = true;
    if (body.velocity.y > 3) item.thrown = false; // on its way down again
    if (item.inside && !item.held && body.bounds.min.y < 0 && body.velocity.y < 0) {
      if (item.thrown) return launch(item, -body.velocity.y / STEP);
      Body.setVelocity(body, { x: body.velocity.x, y: -body.velocity.y * 0.4 });
    }
    const speed = Math.hypot(body.velocity.x, body.velocity.y);
    if (speed > FASTEST) Body.setVelocity(body, { x: (body.velocity.x * FASTEST) / speed, y: (body.velocity.y * FASTEST) / speed });
    if (x < -50 || x > width + 50 || y > floor + 80) {
      Body.setPosition(body, { x: width / 2, y: 60 });
      Body.setVelocity(body, { x: 0, y: 0 });
    }
  }
  function draw() {
    for (const { body, el } of items) {
      const [x, y] = [body.position.x - el.offsetWidth / 2, body.position.y - el.offsetHeight / 2];
      el.style.transform = `translate(${x}px, ${y}px) rotate(${body.angle}rad)`;
    }
  }
  function tick(now: number) {
    let left = Math.min(50, now - last);
    for (; left >= STEP; left -= STEP) move();
    last = now - left;
    draw();
    frame = requestAnimationFrame(tick);
  }
  const run = () => {
    if (frame || !onScreen) return;
    fallen = true;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  };
  const halt = () => {
    cancelAnimationFrame(frame);
    frame = 0;
  };

  els.forEach((el, i) => {
    const { hint, flies } = lozenges[i]!;
    const at = ({ clientX, clientY }: PointerEvent) => {
      const { left, top } = box.getBoundingClientRect();
      return { x: clientX - left, y: clientY - top };
    };
    let grip: Grip | undefined;
    let path: { x: number; y: number; t: number }[] = [];
    let moved = false;
    let lastTap = 0;
    let opens = false; // the next click may go through

    const drop = () => {
      const item = items[i]!;
      if (grip) Composite.remove(engine.world, grip);
      grip = undefined;
      item.held = false;
      el.classList.remove("held");
    };
    /**
     * Lets go, however that came about: true if it flew off. The arrow goes at once on an upward flick, or when let go at the top.
     * Any other throw that carries it to the top sets it off when it gets there (see `keepIn`).
     */
    const release = (now: number) => {
      if (!grip) return false;
      drop();
      const item = items[i]!;
      const [a, z] = [path[0], path.at(-1)];
      if (!moved || !flies || !a || !z) return false;
      const ms = Math.max(8, z.t - a.t);
      const [vx, vy] = [(z.x - a.x) / ms, (z.y - a.y) / ms];
      const flicked = now - z.t < 120 && vy < -0.35 && -vy > Math.abs(vx) * 0.6;
      if (flicked || Math.min(item.body.bounds.min.y, z.y) < 24) {
        launch(item, Math.max(1, -vy));
        return true;
      }
      item.thrown = true;
      return false;
    };

    el.addEventListener("pointerdown", (event) => {
      const item = items[i];
      if (event.button || !item) return;
      const p = at(event);
      el.setPointerCapture(event.pointerId);
      moved = false;
      path = [{ ...p, t: event.timeStamp }];
      item.held = true;
      item.thrown = false;
      items.forEach(({ body }) => Sleeping.set(body, false));
      const { position } = item.body;
      grip = Constraint.create({ pointA: p, bodyB: item.body, pointB: { x: p.x - position.x, y: p.y - position.y }, stiffness: 0.12, damping: 0.08, length: 0 });
      Composite.add(engine.world, grip);
      el.classList.add("held");
    }, { signal });
    el.addEventListener("pointermove", (event) => {
      const start = path[0];
      if (!grip || !start) return;
      const p = at(event);
      moved ||= Math.hypot(p.x - start.x, p.y - start.y) > 6;
      path.push({ ...p, t: event.timeStamp });
      while (path.length > 2 && event.timeStamp - path[0]!.t > 120) path.shift(); // always two, or a busy computer has nothing to measure
      grip.pointA = { x: Math.max(4, Math.min(width - 4, p.x)), y: Math.max(4, Math.min(floor - 4, p.y)) };
      Sleeping.set(items[i]!.body, false);
    }, { signal });
    el.addEventListener("pointerup", (event) => {
      const wasHeld = grip !== undefined;
      opens = false;
      if (release(event.timeStamp)) return;
      if (!wasHeld || moved) {
        lastTap = 0;
        return;
      }
      if (!flies && event.timeStamp - lastTap < 420) {
        lastTap = 0;
        opens = true;
        return;
      }
      // A first tap makes it hop, and says what a second one does.
      lastTap = event.timeStamp;
      const { body } = items[i]!;
      Body.setVelocity(body, { x: (Math.random() - 0.5) * 4, y: -9 });
      Body.setAngularVelocity(body, hint ? (Math.random() - 0.5) * 0.12 : 0.5);
      if (hint) say(`${event.pointerType === "mouse" ? "Double click" : "Double tap"}: ${hint}`);
    }, { signal });
    for (const type of ["pointercancel", "lostpointercapture"] as const) el.addEventListener(type, ({ timeStamp }) => release(timeStamp), { signal });
    el.addEventListener("dragstart", (event) => event.preventDefault(), { signal });
    // detail 0 is the keyboard, which opens things with one press as usual.
    el.addEventListener("click", (event) => {
      if (event.detail === 0 || opens) return;
      event.preventDefault();
      event.stopPropagation();
    }, { capture: true, signal });
  });

  build();
  const watch = new IntersectionObserver(
    (entries) => {
      const entry = entries.at(-1); // a busy page gets several at once
      if (!entry) return;
      if (!entry.isIntersecting) {
        onScreen = false;
        halt();
      } else if (entry.intersectionRatio >= 0.33) {
        onScreen = true;
        run();
      }
    },
    { threshold: [0, 0.33] },
  );
  watch.observe(title);
  let resized = 0;
  const resize = new ResizeObserver(() => {
    if (box.clientWidth === width) return;
    clearTimeout(resized);
    resized = window.setTimeout(build, 150);
  });
  resize.observe(box);

  return () => {
    events.abort();
    halt();
    watch.disconnect();
    resize.disconnect();
    clearTimeout(resized);
  };
}

/** Where each letter of a title really sits on the screen, so the lozenges can land on it. */
function lettersOf(title: HTMLElement): Solid[] {
  const { fontSize, fontFamily } = getComputedStyle(title);
  const pen = document.createElement("canvas").getContext("2d");
  const text = title.firstChild;
  if (!pen || !(text instanceof Text)) return [];
  pen.font = `400 ${fontSize} ${fontFamily}`;
  const range = document.createRange();
  return [...text.data.toUpperCase()].flatMap((letter, i) => {
    if (letter === " ") return [];
    range.setStart(text, i);
    range.setEnd(text, i + 1);
    const box = range.getBoundingClientRect();
    const ink = pen.measureText(letter);
    const base = box.top + ink.fontBoundingBoxAscent;
    return [{ letter, left: box.left - ink.actualBoundingBoxLeft, right: box.left + ink.actualBoundingBoxRight, top: base - ink.actualBoundingBoxAscent, base }];
  });
}

/** The arrow leaves through the top of the window, hangs there for a moment as the page follows, then is gone. A harder throw is faster. */
function flyOff(el: HTMLElement, speed: number) {
  const ms = Math.max(800, 1500 - speed * 180);
  const at = el.getBoundingClientRect();
  const size = el.offsetWidth;
  const ghost = el.cloneNode(true) as HTMLElement;
  Object.assign(ghost.style, { position: "fixed", zIndex: "50", transform: "none", left: `${at.left + (at.width - size) / 2}px`, top: `${at.top + (at.height - size) / 2}px` });
  ghost.inert = true;
  document.body.append(ghost);
  el.style.visibility = "hidden";
  const pause = Math.max(0, at.top - innerHeight * 0.38);
  const flight = ghost.animate(
    [
      { transform: "none" },
      { transform: `translateY(${-pause}px)`, offset: 0.35 },
      { transform: `translateY(${-pause - 24}px)`, offset: 0.72 },
      { transform: `translateY(${-at.top - size * 2}px)` },
    ],
    { duration: ms, easing: "cubic-bezier(0.22, 0.61, 0.36, 1)" },
  );
  void flight.finished.finally(() => {
    ghost.remove();
    el.style.visibility = "";
  });
  toTop(ms);
}
