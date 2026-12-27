/**
 * What the 404 page (repel.ts) and the dot strip (stir.ts) share: dots that are pushed away by the mouse or a finger,
 * like two magnets of the same pole, and glide straight back.
 */

/** How far the push reaches, as a share of the hole it opens. More than half would make dots overtake each other. */
const PUSH = 0.48;
/** Nearer to its place than this, in pixels, a dot counts as home. */
const HOME = 0.2;

/** Moves one dot's offset (two numbers from `i` in `off`) a step on. `dx`, `dy`: from the magnet to the dot's place. Returns whether it is still on the move. */
export function drift(off: Float32Array, i: number, dx: number, dy: number, reach: number, step: number, pace: number) {
  let [wantX, wantY] = [0, 0];
  const far = Math.sqrt(dx * dx + dy * dy) || 0.01;
  if (far < reach) {
    const k = (reach * PUSH * (1 - far / reach) ** 2) / far;
    wantX = dx * k;
    wantY = dy * k;
  }
  const [restX, restY] = [wantX - off[i]!, wantY - off[i + 1]!];
  if (Math.abs(restX) + Math.abs(restY) < HOME) {
    off[i] = wantX;
    off[i + 1] = wantY;
    return false;
  }
  // Quick to flee, slower to come home, and each at its own pace so they don't return as one sheet.
  const rate = Math.min(1, step * (far < reach ? 14 : 3 + (pace % 7) * 0.5));
  off[i]! += restX * rate;
  off[i + 1]! += restY * rate;
  return true;
}

/** Reports where the mouse or finger is on the screen. It never holds up scrolling. */
export function followMagnet(signal: AbortSignal, follow: (x: number, y: number) => void, letGo: () => void) {
  const on = { passive: true, signal };
  let last: [number, number] | null = null;
  const at = (x: number, y: number) => follow(...(last = [x, y]));
  const gone = () => {
    last = null;
    letGo();
  };
  addEventListener("pointermove", (e) => e.pointerType !== "touch" && at(e.clientX, e.clientY), on);
  document.documentElement.addEventListener("pointerleave", (e) => e.pointerType !== "touch" && gone(), on);
  // Touch events, not pointer events: those stop as soon as the page scrolls under the finger.
  for (const type of ["touchstart", "touchmove"] as const) addEventListener(type, (e) => at(e.touches[0]!.clientX, e.touches[0]!.clientY), on);
  for (const type of ["touchend", "touchcancel"] as const) addEventListener(type, gone, on);
  addEventListener("scroll", () => last && follow(...last), on);
}

/** A round dot `side` pixels wide, as how solid each of its pixels is. */
export function roundDot(side: number, share: number) {
  const pen = Object.assign(document.createElement("canvas"), { width: side, height: side }).getContext("2d")!;
  pen.arc(side / 2, side / 2, side * share, 0, 7);
  pen.fill();
  return pen.getImageData(0, 0, side, side).data.filter((_, i) => i % 4 === 3);
}

/** A canvas whose pixels are written directly: thousands of small dots a frame, much quicker than drawing each one. */
export class Pixels {
  private readonly pen: CanvasRenderingContext2D;
  private readonly image: ImageData;
  private readonly all: Uint32Array;
  private readonly ink: number;
  constructor(canvas: HTMLCanvasElement) {
    this.pen = canvas.getContext("2d")!;
    this.image = this.pen.createImageData(canvas.width, canvas.height);
    this.all = new Uint32Array(this.image.data.buffer);
    const [r, g, b] = getComputedStyle(canvas).color.match(/[\d.]+/g)!.map(Number) as [number, number, number];
    this.ink = (b << 16) | (g << 8) | r;
  }

  /** Empties a patch, lets `fill` stamp its dots again and shows it. */
  redraw(left: number, top: number, right: number, bottom: number, fill: () => void) {
    const { width, height } = this.image;
    const [x, y] = [Math.max(0, Math.floor(left)), Math.max(0, Math.floor(top))];
    const [w, h] = [Math.min(width, Math.ceil(right)) - x, Math.min(height, Math.ceil(bottom)) - y];
    if (w <= 0 || h <= 0) return;
    for (let row = y; row < y + h; row++) this.all.fill(0, row * width + x, row * width + x + w);
    fill();
    this.pen.putImageData(this.image, 0, 0, x, y, w, h);
  }

  /** Where dots overlap, the more solid one wins, so stamping one twice changes nothing. */
  stamp(dot: Uint8ClampedArray, side: number, left: number, top: number, bright: number) {
    const { all, ink } = this;
    const { width, height } = this.image;
    const [x0, y0] = [Math.round(left), Math.round(top)];
    for (let y = Math.max(0, -y0); y < side && y0 + y < height; y++)
      for (let x = Math.max(0, -x0); x < side && x0 + x < width; x++) {
        const solid = (dot[y * side + x]! * bright + 0.5) | 0;
        const i = (y0 + y) * width + x0 + x;
        if (solid > all[i]! >>> 24) all[i] = (solid << 24) | ink;
      }
  }
}
