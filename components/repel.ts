/**
 * The dots on the "page not found" page. They spell Fred's name, turn into 404, and are pushed away by the mouse or a finger
 * like two magnets of the same pole. They glide straight back, never past their place. With reduced motion, the 404 just stands there.
 */

import { drift, followMagnet, Pixels, roundDot } from "./magnet";

const HOLD = 1000; // how long the name shows, in ms
const TURN = 700; // how long one dot takes from the name to the 404
const SWEEP = 500; // the dots on the right leave this much later than those on the left

const smooth = (t: number) => {
  const k = Math.max(0, Math.min(1, t));
  return k * k * (3 - 2 * k);
};

type Line = { text: string; left: number; base: number; size: number };
type Dots = {
  /** Where each dot belongs: in the name, and in the 404. */
  from: Float32Array;
  to: Float32Array;
  /** How far each dot is pushed off its place right now. */
  off: Float32Array;
  /** Where each dot was last drawn. */
  at: Float32Array;
  /** Dots before this one are the faint field, the rest are the letters. */
  letters: number;
  count: number;
  /** How bright each dot is, 0 to 1. */
  glow: Float32Array;
};

/** Draws until the function it returns is called. `recolour` is the event that says the colours changed. */
export function startLostDots(canvas: HTMLCanvasElement, name: string, recolour: string) {
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const events = new AbortController();
  const { signal } = events;
  let dots: Dots | undefined;
  let pixels: Pixels;
  let gap = 4; // from one dot to the next
  let sharp = 2; // canvas pixels for each page pixel
  let lamp: Uint8ClampedArray;
  let speck: Uint8ClampedArray;
  let frame = 0;
  let last = 0;
  let began = 0; // when the name appeared
  let demo = 0; // when the invisible finger that shows phones what to do set off
  let whole = true; // the next drawing starts from an empty canvas
  let magnet: { x: number; y: number } | null = null;

  const layOut = () => {
    const { clientWidth: width, clientHeight: height } = canvas;
    const phone = width <= 600;
    sharp = Math.max(2, Math.min(3, devicePixelRatio));
    gap = phone ? 3 : Math.max(4, Math.round(width / 360));
    Object.assign(canvas, { width: Math.round(width * sharp), height: Math.round(height * sharp) });
    const side = Math.round(gap * sharp);
    lamp = roundDot(side, 0.42);
    speck = roundDot(side, 0.25);
    pixels = new Pixels(canvas);
    whole = true;
    dots = place(canvas, name, gap, phone);
  };

  const draw = (now: number) => {
    frame = 0;
    if (!dots) return;
    const passed = still.matches ? Infinity : now - began;
    const step = Math.min(0.05, Math.max(0, now - last) / 1000);
    last = now;
    const { from, to, off, at, letters, count, glow } = dots;
    const { clientWidth: width, clientHeight: height } = canvas;
    const reach = width <= 600 ? 90 : Math.max(150, width * 0.13);

    let pull = magnet;
    if (demo && !pull) {
      const t = (now - demo) / 1800;
      if (t < 1) pull = { x: width * (t * 1.6 - 0.3), y: to[letters * 2 + 1]! + Math.sin(t * 5) * height * 0.06 };
      else demo = 0;
    }

    let moving = passed < HOLD + SWEEP + TURN || demo > 0;
    let [left, high, right, low] = whole ? [0, 0, width, height] : [width, height, 0, 0]; // the patch that changes
    whole = false;
    for (let i = 0; i < count; i++) {
      const [a, b] = [i * 2, i * 2 + 1];
      const turned = i < letters ? 1 : smooth((passed - HOLD - (SWEEP * to[a]!) / width) / TURN);
      const x = from[a]! + (to[a]! - from[a]!) * turned;
      const y = from[b]! + (to[b]! - from[b]!) * turned;
      if (drift(off, a, pull ? x - pull.x : reach, pull ? y - pull.y : reach, reach, step, i)) moving = true;
      const [nowX, nowY] = [Math.fround(x + off[a]!), Math.fround(y + off[b]!)];
      if (nowX === at[a] && nowY === at[b]) continue;
      left = Math.min(left, nowX, at[a]!);
      right = Math.max(right, nowX, at[a]!);
      high = Math.min(high, nowY, at[b]!);
      low = Math.max(low, nowY, at[b]!);
      at[a] = nowX;
      at[b] = nowY;
    }
    // Only the patch where something moved is wiped and drawn again.
    const side = Math.round(gap * sharp);
    if (right >= left)
      pixels.redraw((left - gap) * sharp, (high - gap) * sharp, (right + gap) * sharp, (low + gap) * sharp, () => {
        for (let i = 0; i < count; i++) {
          const [x, y] = [at[i * 2]!, at[i * 2 + 1]!];
          if (x < left - gap * 2 || x > right + gap * 2 || y < high - gap * 2 || y > low + gap * 2) continue;
          pixels.stamp(i < letters ? speck : lamp, side, (x - gap / 2) * sharp, (y - gap / 2) * sharp, glow[i]!);
        }
      });
    canvas.dataset.state = moving ? "moving" : "still";
    if (moving) wake();
  };
  const wake = () => {
    if (!frame) frame = requestAnimationFrame(draw);
  };
  /** Starts moving again after a rest, without counting the rest as one long step. */
  const stirUp = () => {
    if (!frame) last = performance.now();
    wake();
  };

  followMagnet(
    signal,
    (x, y) => {
      if (still.matches) return;
      const box = canvas.getBoundingClientRect();
      magnet = { x: x - box.left, y: y - box.top };
      demo = 0;
      stirUp();
    },
    () => {
      magnet = null;
      stirUp();
    },
  );

  const again = () => {
    layOut();
    stirUp();
  };
  let demoTimer = 0;
  const [face] = getComputedStyle(canvas).fontFamily.split(","); // without the stand-in fonts: a missing one would count as a failure
  void document.fonts.load(`44px ${face}`).then(() => {
    if (signal.aborted) return;
    began = performance.now();
    again();
    let size = [canvas.clientWidth, canvas.clientHeight];
    const watch = new ResizeObserver(() => {
      const next = [canvas.clientWidth, canvas.clientHeight];
      if (next[0] === size[0] && next[1] === size[1]) return;
      size = next;
      again();
    });
    watch.observe(canvas);
    signal.addEventListener("abort", () => watch.disconnect());
    if (matchMedia("(hover: none)").matches && !still.matches)
      demoTimer = window.setTimeout(() => {
        if (magnet) return;
        demo = performance.now();
        stirUp();
      }, HOLD + SWEEP + TURN + 300);
  });
  addEventListener(recolour, () => dots && again(), { signal });
  still.addEventListener("change", stirUp, { signal });

  return () => {
    events.abort();
    clearTimeout(demoTimer);
    cancelAnimationFrame(frame);
  };
}

/** Works out every dot: the faint field over the whole canvas, then the letters. */
function place(canvas: HTMLCanvasElement, name: string, gap: number, phone: boolean): Dots {
  const { clientWidth: width, clientHeight: height } = canvas;
  const style = getComputedStyle(canvas);
  const [margin, top, below] = ["--margin", "--above", "--below"].map((space) => parseFloat(style.getPropertyValue(space))) as [number, number, number];
  const room = height - top - below;
  const cols = Math.ceil((width - margin) / gap);
  const rows = Math.floor(height / gap);

  const pen = Object.assign(document.createElement("canvas"), { width: cols * 3, height: rows * 3 }).getContext("2d", { willReadFrequently: true })!;
  const font = (size: number) => (pen.font = `400 ${size}px ${style.fontFamily}`);
  font(1000);
  const shape = (text: string) => {
    const m = pen.measureText(text);
    return { wide: m.width / 1000, tall: m.actualBoundingBoxAscent / 1000 };
  };

  // The 404: one figure on each of the Work wall's three column lines, as big as the column or the screen allows.
  const column = (width - margin * 2 - 12) / 3;
  const four = shape("4");
  const size = Math.min((column * (phone ? 1 : 0.94)) / Math.max(four.wide, shape("0").wide), room / four.tall);
  const base = top + (room + size * four.tall) / 2;
  const lost: Line[] = [..."404"].map((text, i) => ({ text, left: margin + i * (column + 6), base, size }));

  // The name: one line, or a line for each word on phones.
  const words = phone ? name.toUpperCase().split(" ") : [name.toUpperCase()];
  const wordSize = Math.min((width - margin * 2) / Math.max(...words.map((word) => shape(word).wide)), room / words.length);
  const tall = shape("F").tall * wordSize;
  const line = tall * 1.12;
  const first = top + (room - line * (words.length - 1) + tall) / 2;
  const title: Line[] = words.map((text, i) => ({ text, left: margin, base: first + i * line, size: wordSize }));

  /** The places on the dot grid that these lines of type cover by half or more, from left to right. */
  const covered = (lines: Line[]) => {
    pen.setTransform(1, 0, 0, 1, 0, 0);
    pen.clearRect(0, 0, cols * 3, rows * 3);
    pen.setTransform(3 / gap, 0, 0, 3 / gap, (-margin * 3) / gap, 0);
    for (const { text, left, base: y, size: s } of lines) {
      font(s);
      pen.fillText(text, left + pen.measureText(text).actualBoundingBoxLeft, y);
    }
    const { data } = pen.getImageData(0, 0, cols * 3, rows * 3);
    const found: number[] = [];
    for (let col = 0; col < cols; col++)
      for (let row = 0; row < rows; row++) {
        let sum = 0;
        for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) sum += data[((row * 3 + y) * cols * 3 + col * 3 + x) * 4 + 3]!;
        if (sum > 9 * 127) found.push(margin + (col + 0.5) * gap, (row + 0.5) * gap);
      }
    return found;
  };
  const four04 = covered(lost);
  const called = covered(title);

  const wide = gap * 3; // the field is looser than the letters
  const field: number[] = [];
  const light: number[] = [];
  const start = margin + gap / 2 - Math.ceil(margin / wide) * wide;
  for (let y = gap / 2; y < height; y += wide)
    for (let x = start; x < width + wide; x += wide) {
      field.push(x, y);
      light.push(0.3 * smooth((1 - Math.abs(y / height - 0.5) * 2) / 0.6));
    }

  const letters = field.length / 2;
  const count = letters + four04.length / 2;
  const to = Float32Array.from([...field, ...four04]);
  const from = to.slice();
  // The 404 has more dots than the name, so some start on top of each other.
  const share = called.length / four04.length;
  for (let i = 0; i < four04.length / 2; i++) {
    const j = Math.floor(i * share) * 2;
    from[(letters + i) * 2] = called[j]!;
    from[(letters + i) * 2 + 1] = called[j + 1]!;
  }
  const glow = new Float32Array(count).fill(1);
  glow.set(light);
  return { from, to, off: new Float32Array(count * 2), at: from.slice(), letters, count, glow };
}
