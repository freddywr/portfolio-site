/**
 * Drawing for the strip under the films: a flat world map, the Storm + Shelter mark and the UK time, all made of small round lamps.
 *
 * - Every lamp shares one grid as wide as the screen. No lines and no frames (Fred, 26 Dec 2026).
 * - The lamps sit as close as the screen can show them apart, always a whole number of the screen's own pixels, so they stay sharp.
 * - Behind them is a field of very faint lamps that fades away above and below.
 */

const STORM = "M60 0L0 60h32.6v39.4L92.5 39.5H60zM147.6 0v39.6H108v20.8h39.6V100h20.8V60.4H208V39.6h-39.6V0zM267.8 0L228 39.6V100h20.7V60.4h38.1V100h20.7V39.6z";
const HOME = { lon: -3.18, lat: 51.48 }; // Cardiff
const RAD = Math.PI / 180;

type Phone = boolean;
/** How far apart the lamps are, in pixels. */
const spacing = (phone: Phone) => Math.max(devicePixelRatio < 1.5 ? 3 : 4, Math.round((phone ? 1.6 : 2) * devicePixelRatio)) / devicePixelRatio;
/** Screen pixels drawn for each pixel of the page. Ordinary screens get twice as many, for smoother dots. */
const detail = () => (devicePixelRatio < 1.5 ? 2 : 1) * devicePixelRatio;
/** How far the faint field reaches past the pictures, above and below. Phones get a longer way to fade: over a short one the field looked like a lighter band. */
const reach = (phone: Phone) => (phone ? 80 : 60);

// ---- the world: 1440 x 720 pixels, black sea, grey land, white UK (Natural Earth, public domain) ----
const WIDE = 1440;
const HIGH = 720;
/** 0 sea, 1 land, 2 the UK. */
type World = Uint8Array;
export async function loadWorld(src: string): Promise<World> {
  const picture = new Image();
  picture.src = src;
  await picture.decode();
  const pen = sheet(WIDE, HIGH).getContext("2d", { willReadFrequently: true })!;
  pen.drawImage(picture, 0, 0);
  const { data } = pen.getImageData(0, 0, WIDE, HIGH);
  const world = new Uint8Array(WIDE * HIGH);
  for (let i = 0; i < world.length; i++) world[i] = data[i * 4]! > 192 ? 2 : data[i * 4]! > 64 ? 1 : 0; // a plain loop: Uint8Array.from froze the page
  return world;
}

// ---- lamps ----
const sheet = (width: number, height: number) => Object.assign(document.createElement("canvas"), { width, height });
const ease = (t: number) => {
  const k = Math.max(0, Math.min(1, t));
  return k * k * (3 - 2 * k);
};

/** One canvas of lamps, `cols` by `rows`, `p` pixels apart. */
export class Board {
  readonly pen: CanvasRenderingContext2D;
  cols = 0;
  rows = 0;
  p = 1;
  /** How bright each lamp is, 0 to 255, row by row. */
  levels = new Uint8ClampedArray();
  constructor(readonly canvas: HTMLCanvasElement) {
    this.pen = canvas.getContext("2d")!;
  }

  size(cols: number, rows: number, p: number) {
    const each = Math.round(p * detail());
    Object.assign(this, { cols, rows, p });
    Object.assign(this.canvas, { width: cols * each, height: rows * each });
    Object.assign(this.canvas.style, { width: `${cols * p}px`, height: `${rows * p}px` });
  }

  /**
   * Lights the lamps. `level` says how bright each one is, 0 to 1. A tiny picture holds one pixel for each lamp;
   * it is blown up and cut into lamps, which is much quicker than drawing them one by one.
   */
  light(level: (col: number, row: number) => number) {
    const { cols, rows, pen, canvas } = this;
    const tiny = sheet(cols, rows);
    const ink = tiny.getContext("2d")!;
    const dots = ink.createImageData(cols, rows);
    for (let row = 0, i = 3; row < rows; row++) for (let col = 0; col < cols; col++, i += 4) dots.data[i] = 255 * level(col, row);
    this.levels = dots.data.filter((_, i) => i % 4 === 3);
    ink.putImageData(dots, 0, 0);
    pen.clearRect(0, 0, canvas.width, canvas.height);
    pen.imageSmoothingEnabled = false;
    pen.drawImage(tiny, 0, 0, canvas.width, canvas.height);
    this.cut(0.42);
  }

  /** Cuts whatever is drawn into lamps, in the canvas's own text colour. `fill` is how much of its place a lamp takes, from its middle. */
  private cut(fill: number) {
    const { pen, canvas } = this;
    const each = canvas.width / this.cols;
    const lamp = sheet(each, each);
    const ink = lamp.getContext("2d")!;
    ink.arc(each / 2, each / 2, each * fill, 0, 7);
    ink.fill();
    pen.globalCompositeOperation = "destination-in";
    pen.fillStyle = pen.createPattern(lamp, "repeat")!;
    pen.fillRect(0, 0, canvas.width, canvas.height);
    pen.globalCompositeOperation = "source-in";
    pen.fillStyle = getComputedStyle(canvas).color;
    pen.fillRect(0, 0, canvas.width, canvas.height);
    pen.globalCompositeOperation = "source-over";
  }

  private glow = { most: 0, over: 1 };
  /** How bright the faint lamps are, 0 to 1, `down` the field from its top (0) to its bottom (1). */
  private readonly dim = (down: number) => this.glow.most * ease((1 - Math.abs(down - 0.5) * 2) / this.glow.over);
  /** The same for one row of them. */
  readonly faint = (row: number) => this.dim((row + 0.5) / this.rows);

  /** The lamps that are off: barely there in the middle, nothing by the top and bottom. */
  drawField(phone: Phone) {
    this.glow = phone ? { most: 0.06, over: 1 } : { most: 0.1, over: 0.75 };
    const { pen, canvas } = this;
    const fade = pen.createLinearGradient(0, 0, 0, canvas.height);
    for (let i = 0; i <= 20; i++) fade.addColorStop(i / 20, `rgba(0, 0, 0, ${this.dim(i / 20)})`);
    pen.clearRect(0, 0, canvas.width, canvas.height);
    pen.fillStyle = fade;
    pen.fillRect(0, 0, canvas.width, canvas.height);
    this.cut(0.3);
  }

  /** Lights the lamps a shape covers by half or more. `paint` draws it round the middle, one unit for each lamp. */
  private drawShape(paint: (pen: CanvasRenderingContext2D) => void) {
    const { cols, rows } = this;
    const k = 3; // pixels looked at across each lamp
    const pen = sheet(cols * k, rows * k).getContext("2d", { willReadFrequently: true })!;
    pen.scale(k, k);
    pen.translate(cols / 2, rows / 2);
    paint(pen);
    const { data } = pen.getImageData(0, 0, cols * k, rows * k);
    this.light((col, row) => {
      let sum = 0;
      for (let y = 0; y < k; y++) for (let x = 0; x < k; x++) sum += data[((row * k + y) * cols * k + col * k + x) * 4 + 3]!;
      return sum > k * k * 127 ? 1 : 0;
    });
  }

  /** As tall as the figures beside it, so the two read as one row. */
  drawMark(phone: Phone) {
    this.drawShape((pen) => {
      const k = Math.min((phone ? 48 : 122) / this.p, (this.cols * 0.82) / 3.08) / 100;
      pen.scale(k, k);
      pen.translate(-154, -50);
      pen.fill(new Path2D(STORM));
    });
  }

  drawTime(text: string) {
    const { fontFamily } = getComputedStyle(this.canvas);
    this.drawShape((pen) => {
      pen.font = `400 100px ${fontFamily}`;
      pen.fontKerning = "none";
      const widest = pen.measureText("00:00:00").width;
      pen.font = `400 ${Math.min(170 / this.p, (this.cols * 0.9 * 100) / widest)}px ${fontFamily}`;
      pen.textAlign = "center";
      const { actualBoundingBoxAscent: up, actualBoundingBoxDescent: down } = pen.measureText("0");
      pen.fillText(text, 0, (up - down) / 2);
    });
  }

  /**
   * On computers the land runs off the left of the screen and fades out on its other sides. Phones look closer, at Europe, with the UK
   * above its name, and the land fades to an oval: with straight sides it looked cut out. Returns where Cardiff is, in pixels.
   */
  drawMap(world: World, phone: Phone) {
    const { cols, rows, p } = this;
    const [width, height] = [cols * p, rows * p];
    const degrees = (phone ? 120 : 224) / width; // that one pixel covers
    const top = mercator(71);
    const middle = phone ? 2 : 8;
    const seen = (x: number, y: number) =>
      phone
        ? ease((1 - Math.hypot((x / width) * 2 - 1, (y / height) * 2 - 1)) / 0.5)
        : ease(y / 40) * ease((width - x) / 110) * ease((height - y) / 70);
    // Each lamp looks at nine points around it, so thin coasts and islands are not lost.
    const around = [-1, 0, 1].map((n) => (n * p * degrees) / 3);
    const lats = Array.from({ length: rows }, (_, row) => around.map((d) => latitude(top - (row + 0.5) * p * degrees + d)));
    const at = (lon: number, lat: number) =>
      world[Math.max(0, Math.min(HIGH - 1, Math.trunc((90 - lat) * 4))) * WIDE + Math.trunc(((lon + 540) % 360) * 4)]!;
    this.light((col, row) => {
      const [x, y] = [(col + 0.5) * p, (row + 0.5) * p];
      const lon = (x - width / 2) * degrees + middle;
      if (phone && lon < -30) return 0; // a sliver of Greenland, on its own at the edge, looked like a mistake
      let land = 0;
      let uk = 0;
      for (const d of around)
        for (const lat of lats[row]!) {
          const found = at(lon + d, lat);
          if (found) land++;
          if (found === 2) uk++;
        }
      if (uk > 3) return 1;
      return land > 4 ? 0.45 * seen(x, y) : 0;
    });
    const onLamp = (v: number) => (Math.floor(v / p) + 0.5) * p;
    return { x: onLamp((HOME.lon - middle) / degrees + width / 2), y: onLamp((top - mercator(HOME.lat)) / degrees) };
  }
}
const mercator = (lat: number) => Math.log(Math.tan(Math.PI / 4 + (lat * RAD) / 2)) / RAD;
const latitude = (m: number) => (2 * Math.atan(Math.exp(m * RAD)) - Math.PI / 2) / RAD;

/**
 * Shares one grid of lamps, as wide as the screen, between the three pictures. On a computer they change over in the middle
 * of the Work wall's gaps. Phones have no clock, and the map and the mark take half each.
 */
export function layOut(grid: HTMLElement, phone: Phone) {
  const full = grid.parentElement!.clientWidth;
  const margin = parseFloat(getComputedStyle(grid.parentElement!).paddingLeft);
  const p = spacing(phone);
  const all = Math.ceil(full / p - 0.01);
  const off = (full - all * p) / 2; // a lamp may run off each side
  const side = Math.round(((phone ? full / 2 : margin + (full - margin * 2 - 12) / 3 + 3) - off) / p);
  const cols = phone ? [side, all - side] : [side, all - side * 2, side];
  const rows = Math.round(parseFloat(getComputedStyle(grid).getPropertyValue("--art")) / p);
  const past = Math.round(reach(phone) / p);
  Object.assign(grid.style, { gridTemplateColumns: cols.map((n) => `${n * p}px`).join(" "), marginLeft: `calc(${off}px - var(--margin))`, width: `${all * p}px` });
  grid.style.setProperty("--reach", `${past * p}px`);
  return { p, cols, rows, all, past };
}
