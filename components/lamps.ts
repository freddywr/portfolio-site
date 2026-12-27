/**
 * Drawing for the strip under the films: a flat world map, the Storm + Shelter mark and the UK time, all made of small round lamps.
 *
 * - Every lamp shares one grid as wide as the screen. No lines and no frames (Fred, 26 Dec 2026).
 * - The lamps sit as close as the screen can show them apart, always a whole number of the screen's own pixels, so they stay sharp.
 * - Behind them is a field of very faint lamps that fades away above and below.
 */

const HOME = { lon: -3.18, lat: 51.48 }; // Cardiff
const RAD = Math.PI / 180;

type Phone = boolean;
/** How far apart the lamps are, in pixels. */
const spacing = (phone: Phone) => Math.max(devicePixelRatio < 1.5 ? 3 : 4, Math.round((phone ? 1.6 : 2) * devicePixelRatio)) / devicePixelRatio;
/** Screen pixels drawn for each pixel of the page. Ordinary screens get twice as many, for smoother dots. */
const detail = () => (devicePixelRatio < 1.5 ? 2 : 1) * devicePixelRatio;
/** How far the faint field reaches past the pictures, above and below. */
const reach = (phone: Phone) => (phone ? 32 : 60);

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

  /** How bright the faint lamps of a row are, 0 to 1. */
  readonly faint = (row: number) => 0.1 * ease((1 - Math.abs((row + 0.5) / this.rows - 0.5) * 2) / 0.75);

  /** The lamps that are off: barely there in the middle, nothing by the top and bottom. */
  drawField() {
    const { pen, canvas } = this;
    const fade = pen.createLinearGradient(0, 0, 0, canvas.height);
    for (let i = 0; i <= 20; i++) fade.addColorStop(i / 20, `rgba(0, 0, 0, ${0.1 * ease((1 - Math.abs(i / 20 - 0.5) * 2) / 0.75)})`);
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

  /**
   * Storm + Shelter's bolt, plus and house, as tall as the figures beside them so they read as one row.
   * Each is built from whole lamps: blown up from the logo's own outline, its edges fell between lamps, and the plus and the house
   * came out lopsided (Fred, 27 Dec 2026). A bar is a fifth of the height, and the plus has an arm of the same length on every side.
   * On phones it is as wide as the bright part of the map beside it: bigger, it looked like more than its half (Fred, 27 Dec 2026).
   */
  drawMark(phone: Phone) {
    const { cols, rows, p } = this;
    const about = Math.min((phone ? 32 : 122) / p, (cols * 0.82) / 3.08);
    const bar = Math.round(about * 0.208);
    const arm = Math.round((about - bar) / 2);
    const tall = arm * 2 + bar;
    const low = arm + bar; // where the bar of the plus ends
    const tail = Math.round(tall * 0.326);
    const bolt = low + tail;
    const house = arm * 2 + 1; // an odd number, so the roof ends in one lamp
    const plusAt = bolt + Math.round(tall * 0.155);
    const houseAt = plusAt + tall + Math.round(tall * 0.2);
    const [left, top] = [Math.round((cols - houseAt - house) / 2), Math.round((rows - tall) / 2)];
    const between = (n: number, from: number, to: number) => n >= from && n < to;
    this.light((col, row) => {
      const [x, y] = [col - left, row - top];
      if (!between(y, 0, tall)) return 0;
      if (between(x, 0, bolt)) return between(x + y + 1, low, bolt + tall - low + 1) && (x < low || y >= arm) && (x >= tail || y < low) ? 1 : 0;
      if (between(x, plusAt, plusAt + tall)) return between(x - plusAt, arm, low) || between(y, arm, low) ? 1 : 0;
      const across = x - houseAt;
      if (!between(across, 0, house) || Math.abs(across - arm) > y) return 0;
      return y < low || !between(across, bar, house - bar) ? 1 : 0;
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

  /** The land runs off the left of the screen and fades out on its other sides. On phones it fades on the left too, or bits of Canada stick to the edge. Returns where Cardiff is, in pixels. */
  drawMap(world: World, phone: Phone) {
    const { cols, rows, p } = this;
    const [width, height] = [cols * p, rows * p];
    const degrees = (phone ? 150 : 224) / width; // that one pixel covers
    const top = mercator(71);
    const middle = 8;
    const fade = phone ? { left: 50, top: 24, right: 50, bottom: 40 } : { left: 0, top: 40, right: 110, bottom: 70 };
    // Each lamp looks at nine points around it, so thin coasts and islands are not lost.
    const around = [-1, 0, 1].map((n) => (n * p * degrees) / 3);
    const lats = Array.from({ length: rows }, (_, row) => around.map((d) => latitude(top - (row + 0.5) * p * degrees + d)));
    const at = (lon: number, lat: number) =>
      world[Math.max(0, Math.min(HIGH - 1, Math.trunc((90 - lat) * 4))) * WIDE + Math.trunc(((lon + 540) % 360) * 4)]!;
    this.light((col, row) => {
      const [x, y] = [(col + 0.5) * p, (row + 0.5) * p];
      const lon = (x - width / 2) * degrees + middle;
      let land = 0;
      let uk = 0;
      for (const d of around)
        for (const lat of lats[row]!) {
          const found = at(lon + d, lat);
          if (found) land++;
          if (found === 2) uk++;
        }
      if (uk > 3) return 1;
      return land > 4 ? 0.45 * ease(x / fade.left) * ease(y / fade.top) * ease((width - x) / fade.right) * ease((height - y) / fade.bottom) : 0;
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
