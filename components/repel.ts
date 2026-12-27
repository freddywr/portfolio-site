/**
 * The dots on the "page not found" page. They spell Fred's name, turn into 404, and are pushed away by the mouse or a finger
 * like two magnets of the same pole. They glide straight back, never past their place. With reduced motion, the 404 just stands there.
 */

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
  /** Rows of the field share a brightness, so it is kept per dot but only changes once a row. */
  glow: Float32Array;
};

/** Draws until the function it returns is called. `recolour` is the event that says the colours changed. */
export function startLostDots(canvas: HTMLCanvasElement, name: string, recolour: string) {
  const pen = canvas.getContext("2d")!;
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const events = new AbortController();
  const { signal } = events;
  let dots: Dots | undefined;
  let gap = 7; // from one dot to the next
  let sharp = 1; // screen pixels for each page pixel
  let lamp: HTMLCanvasElement;
  let speck: HTMLCanvasElement;
  let frame = 0;
  let last = 0;
  let began = 0; // when the name appeared
  let demo = 0; // when the invisible finger that shows phones what to do set off
  let whole = true; // the next drawing starts from an empty canvas
  let magnet: { x: number; y: number } | null = null;

  const round = (share: number) => {
    const side = Math.ceil(gap * sharp);
    const dot = Object.assign(document.createElement("canvas"), { width: side, height: side });
    const ink = dot.getContext("2d")!;
    ink.fillStyle = getComputedStyle(canvas).color;
    ink.arc(side / 2, side / 2, gap * sharp * share, 0, 7);
    ink.fill();
    return dot;
  };
  const colour = () => {
    whole = true;
    lamp = round(0.42);
    speck = round(0.2);
  };

  const layOut = () => {
    const { clientWidth: width, clientHeight: height } = canvas;
    const phone = width <= 600;
    sharp = Math.min(2, devicePixelRatio);
    gap = phone ? 4 : Math.max(6, Math.round(width / 205));
    Object.assign(canvas, { width: Math.round(width * sharp), height: Math.round(height * sharp) });
    colour();
    dots = place(canvas, name, gap, phone);
  };

  const draw = (now: number) => {
    frame = 0;
    if (!dots) return;
    const passed = still.matches ? Infinity : now - began;
    const step = Math.min(0.05, (now - last) / 1000 || 0);
    last = now;
    const { from, to, off, at, letters, count, glow } = dots;
    const { clientWidth: width, clientHeight: height } = canvas;
    const phone = width <= 600;
    const reach = phone ? 90 : Math.max(150, width * 0.13);
    const push = reach * 0.48; // more than half would make dots overtake each other

    let pull = magnet;
    if (demo && !pull) {
      const t = (now - demo) / 1800;
      if (t < 1) pull = { x: width * (t * 1.6 - 0.3), y: dots.to[letters * 2 + 1]! + Math.sin(t * 5) * height * 0.06 };
      else demo = 0;
    }

    const fadeIn = smooth(passed / 400);
    const out = 1 - Math.exp(-step * 16);
    let moving = passed < HOLD + SWEEP + TURN || demo > 0;
    if (passed < 500 || still.matches) whole = true;
    let [left, high, right, low] = whole ? [0, 0, width, height] : [width, height, 0, 0]; // the patch that changes
    for (let i = 0; i < count; i++) {
      const [a, b] = [i * 2, i * 2 + 1];
      const turned = i < letters ? 1 : smooth((passed - HOLD - (SWEEP * to[a]!) / width) / TURN);
      const x = from[a]! + (to[a]! - from[a]!) * turned;
      const y = from[b]! + (to[b]! - from[b]!) * turned;
      let wantX = 0;
      let wantY = 0;
      if (pull) {
        const [dx, dy] = [x - pull.x, y - pull.y];
        const far = Math.hypot(dx, dy) || 0.01;
        if (far < reach) {
          const k = (push * (1 - far / reach) ** 2) / far;
          wantX = dx * k;
          wantY = dy * k;
        }
      }
      const restX = wantX - off[a]!;
      const restY = wantY - off[b]!;
      if (Math.abs(restX) + Math.abs(restY) > 0.05) {
        // Quick to flee, slower to come home, and each at its own pace so they don't return as one sheet.
        const rate = wantX || wantY ? out : 1 - Math.exp(-step * (3 + (i % 7) * 0.5));
        off[a]! += restX * rate;
        off[b]! += restY * rate;
        moving = true;
      } else {
        off[a] = wantX;
        off[b] = wantY;
      }
      const [nowX, nowY] = [x + off[a]!, y + off[b]!];
      if (nowX !== at[a] || nowY !== at[b]) {
        left = Math.min(left, nowX, at[a]!);
        right = Math.max(right, nowX, at[a]!);
        high = Math.min(high, nowY, at[b]!);
        low = Math.max(low, nowY, at[b]!);
        at[a] = nowX;
        at[b] = nowY;
      }
    }
    whole = false;
    if (right >= left) {
      // Only the patch where something moved is wiped and drawn again.
      const [x, y] = [Math.floor((left - gap) * sharp), Math.floor((high - gap) * sharp)];
      const [w, h] = [Math.ceil((right + gap) * sharp) - x, Math.ceil((low + gap) * sharp) - y];
      pen.save();
      pen.beginPath();
      pen.rect(x, y, w, h);
      pen.clip();
      pen.clearRect(x, y, w, h);
      let shown = -1;
      for (let i = 0; i < count; i++) {
        const [dotX, dotY] = [at[i * 2]!, at[i * 2 + 1]!];
        if (dotX < left - gap * 2 || dotX > right + gap * 2 || dotY < high - gap * 2 || dotY > low + gap * 2) continue;
        const bright = glow[i]! * fadeIn;
        if (bright !== shown) pen.globalAlpha = shown = bright;
        pen.drawImage(i < letters ? speck : lamp, (dotX - gap / 2) * sharp, (dotY - gap / 2) * sharp);
      }
      pen.restore();
    }
    canvas.dataset.state = moving ? "moving" : "still";
    if (moving) wake();
  };
  const wake = () => {
    if (!frame) frame = requestAnimationFrame(draw);
  };

  const follow = (x: number, y: number) => {
    if (still.matches) return;
    const box = canvas.getBoundingClientRect();
    magnet = { x: x - box.left, y: y - box.top };
    demo = 0;
    if (!frame) last = performance.now();
    wake();
  };
  const letGo = () => {
    magnet = null;
    if (!frame) last = performance.now();
    wake();
  };
  const on = { passive: true, signal };
  addEventListener("pointermove", (e) => e.pointerType !== "touch" && follow(e.clientX, e.clientY), on);
  document.documentElement.addEventListener("pointerleave", letGo, on);
  // Touch events, not pointer events: those stop as soon as the page scrolls under the finger.
  for (const type of ["touchstart", "touchmove"] as const) addEventListener(type, (e) => follow(e.touches[0]!.clientX, e.touches[0]!.clientY), on);
  for (const type of ["touchend", "touchcancel"] as const) addEventListener(type, letGo, on);

  const again = () => {
    layOut();
    last = performance.now();
    wake();
  };
  let demoTimer = 0;
  const [face] = getComputedStyle(canvas).fontFamily.split(","); // without the stand-in fonts: a missing one would count as a failure
  void document.fonts.load(`44px ${face}`).then(() => {
    if (signal.aborted) return;
    began = performance.now();
    again();
    // The address bar of a phone slides away while scrolling: only a new width or a clearly new height counts.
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
        demo = last = performance.now();
        wake();
      }, HOLD + SWEEP + TURN + 300);
  });
  addEventListener(recolour, () => dots && (colour(), wake()), { signal });
  still.addEventListener("change", wake, { signal });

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

  const wide = gap * 2; // the field is looser than the letters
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
