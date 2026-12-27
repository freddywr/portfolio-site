import type { Board } from "./lamps";
import { drift, Pixels, roundDot } from "./magnet";

type Part = { board: Board; col: number; row: number };
type Box = { left: number; top: number; right: number; bottom: number }; // in lamps

/**
 * Lets the lamps of the dot strip make way for the mouse or a finger (Fred, 27 Dec 2026). From the first touch the faint field's canvas,
 * which lies behind everything, takes over the drawing of the map, the mark and the clock, so lamps can leave their own picture.
 * The faint lamps stay put: without them the hole looked blacker than the page around it (Fred, 27 Dec).
 * Only the patch where lamps move is drawn again, and nothing runs once they are home.
 */
export class Stir {
  private readonly off: Float32Array;
  private readonly side: number;
  private readonly lamp: Uint8ClampedArray;
  private readonly speck: Uint8ClampedArray;
  private pixels: Pixels | undefined;
  private away: Box | null = null; // the lamps that are not home
  private drawn: Box | null = null; // the patch that was drawn last
  private magnet: { x: number; y: number } | null = null;
  private frame = 0;
  private last = 0;

  constructor(
    private readonly strip: HTMLElement,
    private readonly field: Board,
    private readonly parts: Part[],
    private readonly pin: SVGSVGElement,
    private readonly reach: number,
  ) {
    this.off = new Float32Array(field.cols * field.rows * 2);
    this.side = field.canvas.width / field.cols;
    this.lamp = roundDot(this.side, 0.42);
    this.speck = roundDot(this.side, 0.3);
  }

  follow(x: number, y: number) {
    const box = this.field.canvas.getBoundingClientRect();
    const at = { x: x - box.left, y: y - box.top };
    if (at.y < -this.reach || at.y > box.height + this.reach) return this.letGo();
    this.magnet = at;
    this.wake();
  }
  letGo() {
    if (!this.magnet) return;
    this.magnet = null;
    this.wake();
  }
  /** One of the pictures has changed. */
  refresh(board: Board) {
    const part = this.parts.find((one) => one.board === board);
    if (this.pixels && part) this.draw({ left: part.col, top: part.row, right: part.col + board.cols, bottom: part.row + board.rows });
  }
  stop() {
    cancelAnimationFrame(this.frame);
    delete this.strip.dataset.stirred;
    this.pin.style.translate = "";
  }

  private wake() {
    if (this.frame) return;
    this.last = performance.now();
    this.frame = requestAnimationFrame(this.step);
  }

  private readonly step = (now: number) => {
    const { off, magnet, reach } = this;
    const { cols, rows, p } = this.field;
    const seconds = Math.min(0.05, Math.max(0, now - this.last) / 1000);
    this.last = now;
    this.frame = 0;
    if (!this.pixels) {
      this.pixels = new Pixels(this.field.canvas);
      this.draw({ left: 0, top: 0, right: cols, bottom: rows });
      this.strip.dataset.stirred = "";
    }
    const near = magnet && { left: Math.floor((magnet.x - reach) / p), top: Math.floor((magnet.y - reach) / p), right: Math.ceil((magnet.x + reach) / p), bottom: Math.ceil((magnet.y + reach) / p) };
    const look = this.inside(join(near, this.away));
    let away: Box | null = null;
    let patch: Box | null = null;
    let moving = false;
    if (look)
      for (let row = look.top; row < look.bottom; row++)
        for (let col = look.left; col < look.right; col++) {
          const i = (row * cols + col) * 2;
          const [dx, dy] = magnet ? [(col + 0.5) * p - magnet.x, (row + 0.5) * p - magnet.y] : [reach, reach];
          if (!off[i] && !off[i + 1] && dx * dx + dy * dy >= reach * reach) continue;
          if (drift(off, i, dx, dy, reach, seconds, i >> 1)) moving = true;
          const [x, y] = [col + off[i]! / p, row + off[i + 1]! / p];
          patch = grow(patch, Math.min(col, x), Math.min(row, y), Math.max(col, x) + 1, Math.max(row, y) + 1);
          if (off[i] || off[i + 1]) away = grow(away, col, row, col + 1, row + 1);
        }
    this.away = away;
    const change = join(patch, this.drawn);
    this.drawn = patch;
    if (change) this.draw(change);
    // The red dot rides along with the lamp it sits on.
    const [col, row] = [Math.floor(parseFloat(this.pin.style.left) / p), Math.floor(parseFloat(this.pin.style.top) / p) + this.parts[0]!.row];
    const i = (row * cols + col) * 2;
    this.pin.style.translate = `${off[i]}px ${off[i + 1]}px`;
    if (moving) this.frame = requestAnimationFrame(this.step);
  };

  private inside(box: Box | null) {
    const { cols, rows } = this.field;
    return box && { left: Math.max(0, Math.floor(box.left)), top: Math.max(0, Math.floor(box.top)), right: Math.min(cols, Math.ceil(box.right)), bottom: Math.min(rows, Math.ceil(box.bottom)) };
  }

  private draw(change: Box) {
    const { off, side, pixels, lamp, speck } = this;
    const { cols, p, faint } = this.field;
    const { left, top, right, bottom } = this.inside(change)!;
    const k = side / p;
    pixels!.redraw(left * side, top * side, right * side, bottom * side, () => {
      for (let row = top; row < bottom; row++) {
        const glow = faint(row);
        for (let col = left; col < right; col++) {
          const i = (row * cols + col) * 2;
          const [x, y] = [col * side + off[i]! * k, row * side + off[i + 1]! * k];
          if (glow > 0.002) pixels!.stamp(speck, side, col * side, row * side, glow);
          for (const { board, col: c, row: r } of this.parts) {
            if (col < c || col >= c + board.cols || row < r || row >= r + board.rows) continue;
            const level = board.levels[(row - r) * board.cols + col - c]!;
            if (level) pixels!.stamp(lamp, side, x, y, level / 255);
          }
        }
      }
    });
  }
}

const grow = (box: Box | null, left: number, top: number, right: number, bottom: number): Box => {
  if (!box) return { left, top, right, bottom };
  if (left < box.left) box.left = left;
  if (top < box.top) box.top = top;
  if (right > box.right) box.right = right;
  if (bottom > box.bottom) box.bottom = bottom;
  return box;
};
const join = (a: Box | null, b: Box | null) => (a && b ? grow({ ...a }, b.left, b.top, b.right, b.bottom) : (a ?? b));
