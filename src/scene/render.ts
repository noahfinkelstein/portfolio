/* The view west from Prospect Terrace, drawn pixel by pixel into a small
   buffer. No canvas API here, so it runs in the browser and in Node alike.

   prepare(view, ms)          everything that only changes with the clock
   frame(prepared, t, state)  one animation frame (t in seconds)

   World coordinates: 560 wide, y 0 at the top of a 240-tall world. A view that
   is taller gets more sky; a narrower one shows the right-hand side. */

import { altAz, FIGURES, monthInProvidence, moon, STARS, sun } from "./sky";

export type RGB = [number, number, number];
export type Buf = { w: number; h: number; d: Uint8ClampedArray };
/** foot: extra rows of hillside below the world, for controls to sit on. */
export type View = { w: number; h: number; foot?: number };
export type SceneState = {
  figures: boolean;
  /** The rook: where it is, which way it rolls, where it looks (-1 to 1), seconds of joy left. */
  botX: number; botDir: 1 | -1; rolling: boolean; look: number; joy: number;
  meteor?: { x: number; y: number; k: number } | null;
  /** Seconds since the drones took off, or null. */
  drones: number | null;
  /** Seconds since the first firework, or null. */
  boom?: number | null;
  /** Three suns. */
  chaos: boolean;
};

export const WORLD_W = 560;
export const WORLD_H = 240;
const HORIZON = 152;
const PX_PER_DEG = 1.8;
const skyX = (az: number) => 280 + (az - 209) * PX_PER_DEG;
const skyY = (alt: number) => HORIZON - 4 - alt * PX_PER_DEG;

export const hex = (s: string): RGB => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)];
export const mix = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export const mul = (a: RGB, b: RGB): RGB => [a[0] * b[0], a[1] * b[1], a[2] * b[2]];
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));

export function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
export const bayer = (x: number, y: number) => BAYER[(y & 3) * 4 + (x & 3)];

/* --- light ---------------------------------------------------------------- */

export type Light = { alt: number; sky: RGB[]; ambient: RGB; cloud: RGB[]; water: RGB; night: number };
const K: { a: number; sky: string[]; amb: RGB; cloud: string[]; water: string }[] = [
  { a: 28, sky: ["#6fb0d6", "#9ccbe2", "#c9e3e6", "#eef0dd"], amb: [1, 1, 1], cloud: ["#ffffff", "#e6eff2", "#bdd3df"], water: "#6fa3b8" },
  { a: 9, sky: ["#83b4d2", "#b4d1d8", "#ecd9b8", "#ffc98a"], amb: [1.05, 0.95, 0.82], cloud: ["#fff6e2", "#fbd9b4", "#cfb1b4"], water: "#8fa9ad" },
  { a: 1, sky: ["#8fa6cf", "#cdb1c6", "#f7b497", "#ffd07a"], amb: [0.92, 0.72, 0.7], cloud: ["#ffe3bd", "#f9a88c", "#b98bab"], water: "#b08a9c" },
  { a: -1.99, sky: ["#94a1cc", "#cfa4bf", "#f49a86", "#ffbf6b"], amb: [0.78, 0.6, 0.68], cloud: ["#ffd0a4", "#ee8c84", "#a47ba6"], water: "#a07c98" },
  { a: -2, sky: ["#28306a", "#55407f", "#b95a72", "#f7a35c"], amb: [0.5, 0.4, 0.58], cloud: ["#e98678", "#9a5480", "#4d3a72"], water: "#5d4676" },
  { a: -8, sky: ["#131a42", "#222b62", "#46407a", "#a35f74"], amb: [0.33, 0.32, 0.54], cloud: ["#5f568c", "#41407a", "#2b3064"], water: "#2a2f62" },
  { a: -16, sky: ["#0a0f2c", "#111a40", "#1b2a58", "#2f4373"], amb: [0.25, 0.28, 0.47], cloud: ["#33447a", "#263463", "#1a264e"], water: "#18244d" },
];

export function lightAt(alt: number, morning: boolean): Light {
  const top = K[0], end = K[K.length - 1];
  let a = top, b = top, t = 0;
  if (alt <= end.a) a = b = end;
  else if (alt < top.a) for (let i = 1; i < K.length; i++) if (alt > K[i].a) { b = K[i]; a = K[i - 1]; t = (a.a - alt) / (a.a - b.a); break; }
  const sky = a.sky.map((c, i) => mix(hex(c), hex(b.sky[i]), t));
  // The west is pink, not orange, while the sun comes up behind you.
  if (morning && alt < 14) sky[3] = mix(sky[3], alt > -2 ? hex("#f5bcb8") : hex("#7f5f8d"), 0.7 * clamp((14 - alt) / 12));
  return {
    alt, sky,
    ambient: mix(a.amb, b.amb, t),
    cloud: a.cloud.map((c, i) => mix(hex(c), hex(b.cloud[i]), t)),
    water: mix(hex(a.water), hex(b.water), t),
    night: clamp((3 - alt) / 10),
  };
}

/* --- drawing into a buffer -------------------------------------------------- */

export const make = (w: number, h: number): Buf => ({ w, h, d: new Uint8ClampedArray(w * h * 4) });
export function put(b: Buf, x: number, y: number, c: RGB, a = 1) {
  x |= 0; y |= 0;
  if (x < 0 || y < 0 || x >= b.w || y >= b.h) return;
  const i = (y * b.w + x) * 4, d = b.d;
  if (a >= 1) { d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255; return; }
  d[i] += (c[0] - d[i]) * a; d[i + 1] += (c[1] - d[i + 1]) * a; d[i + 2] += (c[2] - d[i + 2]) * a;
  d[i + 3] = Math.max(d[i + 3], 255 * a);
}

/** Draws in world coordinates, applying the light and some distance haze. */
export class Pen {
  /** Extra light after dark: floodlit marble, people near a lamp. */
  boost = 0;
  constructor(public b: Buf, private ox: number, private oy: number, private L: Light, public haze = 0) {}
  shade(c: RGB) { return mix(mix(mul(c, this.L.ambient), mul(c, [1, 0.88, 0.72]), this.boost * this.L.night), mix(this.L.sky[2], this.L.sky[3], 0.5), this.haze); }
  px(x: number, y: number, c: RGB) { put(this.b, x - this.ox, y + this.oy, this.shade(c)); }
  raw(x: number, y: number, c: RGB, a = 1) { put(this.b, x - this.ox, y + this.oy, c, a); }
  rect(x: number, y: number, w: number, h: number, c: RGB) {
    const s = this.shade(c);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) put(this.b, x + i - this.ox, y + j + this.oy, s);
  }
  line(x0: number, y0: number, x1: number, y1: number, c: RGB, th = 1) {
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
    const s = this.shade(c), o = (th - 1) / 2;
    for (let i = 0; i <= n; i++) {
      const x = x0 + ((x1 - x0) * i) / n, y = y0 + ((y1 - y0) * i) / n;
      for (let a = 0; a < th; a++) for (let q = 0; q < th; q++) put(this.b, Math.round(x - o + a) - this.ox, Math.round(y - o + q) + this.oy, s);
    }
  }
  sprite(x: number, y: number, rows: string[], pal: Record<string, RGB>, flip = false) {
    rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) { const c = pal[r[flip ? r.length - 1 - i : i]]; if (c) this.px(x + i, y + j, c); } });
  }
}

/* --- the city ------------------------------------------------------------- */

type Lamp = { x: number; y: number; c: RGB; k: number };
const WARM = hex("#ffd684"), COOL = hex("#dff0ff");
const BASE = 178; // street level

function city(p: Pen, L: Light, snow: boolean): Lamp[] {
  const r = rng(41), lamps: Lamp[] = [];
  const windows = (x: number, y: number, w: number, h: number, dx: number, dy: number, dark: RGB, share = 0.5, tall = 1) => {
    for (let j = y; j + tall <= y + h; j += dy) for (let i = x; i < x + w; i += dx) {
      for (let q = 0; q < tall; q++) p.px(i, j + q, dark);
      if (r() < share) for (let q = 0; q < tall; q++) lamps.push({ x: i, y: j + q, c: r() < 0.16 ? COOL : WARM, k: 0.15 + r() * 0.8 });
    }
  };
  const block = (x: number, h: number, w: number, c: string, o: { roof?: string; dx?: number; dy?: number; share?: number; tall?: number; base?: number } = {}) => {
    const col = hex(c), y = (o.base ?? BASE) - h;
    p.rect(x, y, w, h, col);
    p.rect(x + w - Math.max(2, (w * 0.22) | 0), y, Math.max(2, (w * 0.22) | 0), h, mul(col, [0.76, 0.76, 0.84]));
    p.rect(x - 1, y - 1, w + 2, 1, snow ? hex("#f4f7fb") : o.roof ? hex(o.roof) : mul(col, [1.14, 1.14, 1.12]));
    windows(x + 2, y + 3, w - 3, h - 5, o.dx ?? 3, o.dy ?? 4, mul(col, [0.5, 0.52, 0.62]), o.share ?? 0.45, o.tall ?? 2);
    return y;
  };

  // Far blocks, hazier.
  p.haze = 0.42;
  for (let x = 20; x < WORLD_W; x += 9 + r() * 12) block(x | 0, (13 + r() * 17) | 0, (9 + r() * 11) | 0, ["#b98f7c", "#9d8c8a", "#c4ab93", "#8f95a3"][(r() * 4) | 0], { share: 0.3 });

  p.haze = 0.14;
  // 50 Kennedy Plaza and One Financial Plaza, the two modern slabs.
  block(236, 57, 21, "#8894a6", { dx: 2, dy: 3, tall: 1, share: 0.5 });
  block(313, 68, 19, "#cfc6b6", { dx: 3, dy: 3, tall: 2, share: 0.45 });
  block(205, 42, 24, "#a8826c");
  block(180, 31, 21, "#8c6a62");

  // The Industrial Trust tower ("the Superman building"), stepped limestone.
  const lime = hex("#d9c39c"), limeS = hex("#b49a7c"), slit = hex("#7f6a5e");
  const step = (x: number, y: number, w: number, h: number) => {
    p.rect(x, y, w, h, lime); p.rect(x + ((w * 0.72) | 0), y, w - ((w * 0.72) | 0), h, limeS);
    p.rect(x, y, w, 1, snow ? hex("#f4f7fb") : hex("#efe0bd"));
    for (let i = x + 2; i < x + w - 1; i += 3) for (let j = y + 3; j < y + h; j++) {
      if (j % 4 !== 0) p.px(i, j, slit);
      if (j % 4 === 1 && r() < 0.16) lamps.push({ x: i, y: j, c: WARM, k: 0.2 + r() * 0.75 }, { x: i, y: j + 1, c: WARM, k: 0.2 + r() * 0.75 });
    }
  };
  step(258, 140, 52, 38); step(264, 122, 40, 56); step(269, 104, 30, 60); step(274, 90, 20, 40); step(278, 81, 12, 14);
  p.rect(280, 76, 8, 5, limeS); p.rect(281, 74, 6, 2, hex("#8fa38f")); p.rect(283, 69, 2, 5, hex("#8fa38f"));
  for (const x of [281, 283, 285]) for (const y of [77, 78, 79]) lamps.push({ x, y, c: hex("#a8ffd0"), k: 0.35 });

  // The Biltmore, brick, with its red rooftop sign.
  block(336, 40, 31, "#a5573f", { dx: 3, dy: 4, share: 0.55 });
  p.rect(341, 131, 21, 1, hex("#5a3c3a"));
  for (let i = 0; i < 20; i++) if (i % 3 !== 2) for (let j = 0; j < 4; j++) { p.px(341 + i, 132 + j, hex("#b23a35")); lamps.push({ x: 341 + i, y: 132 + j, c: hex("#ff5a4a"), k: 0.3 }); }

  // The State House on Smith Hill.
  p.haze = 0.12;
  const mar = hex("#f3efe4"), marS = hex("#cfccd0"), marD = hex("#9c9caa"), cx = 420;
  for (let i = -58; i <= 58; i++) p.rect(cx + i, BASE - Math.round(11 * Math.cos((i / 58) * 1.45)), 1, 13, snow ? hex("#e9eef5") : hex("#7d9464"));
  const top = BASE - 11;
  p.boost = 0.42;
  p.rect(cx - 41, top - 15, 82, 15, mar); p.rect(cx + 22, top - 15, 19, 15, marS); p.rect(cx - 43, top - 17, 86, 2, mar);
  windows(cx - 38, top - 12, 26, 11, 4, 5, marD, 0.6); windows(cx + 15, top - 12, 26, 11, 4, 5, marD, 0.6);
  p.rect(cx - 12, top - 19, 24, 19, mar);
  for (let i = -10; i <= 10; i += 4) p.rect(cx + i, top - 14, 1, 14, marD);
  for (let i = 0; i < 5; i++) p.rect(cx - 12 + i * 2, top - 20 - i, 24 - i * 4, 1, mar);
  p.rect(cx - 9, top - 33, 18, 10, mar); p.rect(cx + 4, top - 33, 5, 10, marS);
  for (let i = -7; i <= 7; i += 3) p.rect(cx + i, top - 31, 1, 7, marD);
  for (let y = 0; y <= 12; y++) { const w = Math.round(9.6 * Math.sqrt(1 - (y / 12.4) ** 2)); p.rect(cx - w, top - 34 - y, w * 2 + 1, 1, mar); p.rect(cx + ((w * 0.45) | 0), top - 34 - y, w - ((w * 0.45) | 0) + 1, 1, marS); }
  p.rect(cx - 2, top - 51, 5, 5, mar); p.rect(cx - 1, top - 53, 3, 2, marS); p.rect(cx, top - 58, 1, 5, hex("#d8a63c"));
  for (const s of [-1, 1]) { p.rect(cx + s * 19 - 3, top - 22, 7, 5, mar); p.rect(cx + s * 19 - 2, top - 25, 5, 3, marS); }
  for (let i = -9; i <= 9; i += 2) lamps.push({ x: cx + i, y: top - 34, c: hex("#fff0c4"), k: 0.3 });

  p.boost = 0;
  // Near blocks along the river.
  p.haze = 0.05;
  block(150, 20, 25, "#9a4f3d"); block(177, 16, 28, "#b9886a"); block(60, 17, 30, "#8d5044"); block(94, 22, 20, "#a7705a"); block(118, 15, 29, "#7a5a5c");
  block(0, 19, 27, "#a05c46"); block(30, 14, 26, "#b18e76");
  block(207, 19, 30, "#8a4636"); block(240, 14, 22, "#c0a184"); block(265, 17, 26, "#8f5141"); block(294, 13, 24, "#a98672");
  block(372, 17, 24, "#93503f"); block(446, 18, 27, "#a5674c"); block(476, 24, 22, "#8c4a3c"); block(501, 19, 30, "#ad8268"); block(533, 25, 27, "#7d4740");

  // First Baptist Church in America: the white steeple.
  p.haze = 0;
  const w = hex("#fbf7ec"), wS = hex("#c9c7cf"), sx = 330;
  p.boost = 0.5;
  p.rect(sx - 13, BASE - 18, 27, 18, hex("#ece4d2")); for (let i = 0; i < 7; i++) p.rect(sx - 14 + i * 2, BASE - 19 - i, 29 - i * 4, 1, snow ? hex("#f4f7fb") : hex("#75706f"));
  windows(sx - 10, BASE - 13, 22, 9, 5, 9, hex("#6d6a78"), 0.9, 5);
  ([[9, 14], [7, 10], [5, 9]] as const).reduce((y, [bw, bh]) => {
    p.rect(sx - (bw >> 1), y - bh, bw, bh, w); p.rect(sx + (bw >> 1) - 1, y - bh, 2, bh, wS); p.rect(sx - (bw >> 1) - 1, y - bh, bw + 2, 1, w);
    p.rect(sx, y - bh + 3, 1, bh - 5, hex("#77768a")); return y - bh;
  }, BASE - 24);
  for (let i = 0; i < 17; i++) { const q = Math.round((1 - i / 17) * 2); p.rect(sx - q, BASE - 58 - i, q * 2 + 1, 1, w); if (q) p.px(sx + q, BASE - 58 - i, wS); }
  p.px(sx, BASE - 76, hex("#d8a63c"));

  p.boost = 0;
  // Embankment, lamps and an arched footbridge.
  p.rect(0, BASE, WORLD_W, 5, hex("#a39384")); p.rect(0, BASE, WORLD_W, 1, snow ? hex("#f4f7fb") : hex("#cbbca8"));
  for (let x = 3; x < WORLD_W; x += 8) p.rect(x, BASE + 2, 5, 1, hex("#8a7c74"));
  for (let x = 14; x < WORLD_W; x += 26) { p.rect(x, BASE - 7, 1, 7, hex("#3c3a44")); p.px(x, BASE - 8, hex("#e8dcc0")); lamps.push({ x, y: BASE - 8, c: WARM, k: 0.2 }, { x, y: BASE - 9, c: WARM, k: 0.2 }); }
  for (let x = 6; x < WORLD_W; x += 11 + r() * 15) tuft(p, x | 0, BASE - 1, 3 + ((r() * 3) | 0), r, snow ? ["#dfe6ee", "#a9a4a8", "#7c7278"] : seasonTree(p));
  return lamps;
}

let treePalette = ["#d9823b", "#b9572f", "#7f3b2c"];
const seasonTree = (_: Pen) => treePalette;
function tuft(p: Pen, x: number, y: number, s: number, r: () => number, pal: string[]) {
  for (let j = -s; j <= 0; j++) for (let i = -s; i <= s; i++) if (i * i + j * j * 1.2 <= s * s + r() * 2) p.px(x + i, y + j - 1, hex(pal[clamp(((i + j + s * 1.4) / (s * 1.1)) | 0, 0, 2)]));
}

/* --- College Hill, in front ------------------------------------------------- */

const hillY = (x: number) => Math.round(226 - 29 * (1 / (1 + Math.exp(-(x - 372) / 34))) + Math.sin(x / 23) * 1.3 + Math.sin(x / 9.5) * 0.6);
export const BOT_RANGE: [number, number] = [392, 440];

/* n hair (dark to light: n m l), f face, k hoodie black, g grey panel, G its
   edge, j jeans, J shade, b boots, s strap */
const NOAH = [
  "......mmmmm.......", "....mmllmlmmm.....", "...mlmllmmlmmn....", "..mmlmmlmmmmmmn...", "..mmmmmmnmmmnnn...", "..fmffmmmmmnmnn...", ".fffffffmmnnnn....",
  ".ffffffffnfnn.....", "..fffffffffn......", "..ffffffFF........", "....ffFFF.........", "....kkkkkk........", "...kkkkkkkkk......", "..kkkkkkkkkkk.....",
  "..kkggkkkkkkkk....", "fkkkgggkkkkkkk....", "ffkkkggkkGkkkkk...", ".fkkkkkkkkGkkkk...", "...kkkkkkkGkkkk...", "....kkkkkkkGkkk...", "....kkkkkkkGkkk...", "....kkkkkkkGkkk...",
  "....kkkkkkkkfkk...", "....GkkkkkkkffG...", "....jjjjjjjjjj....", "....jjjjjJjjjj....", "....jjjjjJjjjj....", "....jjjjJJjjjj....", "....jjjj.Jjjjj....", "....jjjj.Jjjj.....",
  "....jjjj.Jjjj.....", "....jjjJ.jjjj.....", "....jjj..jjjJ.....", "....jjj..jjj......", "....jjJ..jjJ......", "...bbbb.bbbb......", "..bbbbb.bbbbb.....",
];
const NOAH_PAL: Record<string, RGB> = { n: hex("#4c3427"), m: hex("#75523a"), l: hex("#a67a50"), f: hex("#f0bd9b"), F: hex("#cf9276"), k: hex("#33343f"), g: hex("#8a8d9a"), G: hex("#565966"), j: hex("#4c6186"), J: hex("#36466a"), b: hex("#8a5b3c") };

/* The robot: a chess rook on treads, with one eye. */
const ROOK = [
  "LLL..MMM..DDD", "LLL..MMM..DDD", "LLLMMMMMMMDDD", ".LMMMMMMMMDD.", ".LKKKKKKKKKD.", ".LKKKKKKKKKD.", ".LKKKKKKKKKD.", ".LKKKKKKKKKD.", ".LMMMMMMMMDD.",
  "..LMMMMMMDD..", "..LMMMMMMDD..", "A.LMMRRMMDD.A", "AALMMRRMMDDAA", "..LMMMMMMDD..", ".LMMMMMMMMDD.", "LLMMMMMMMMMDD",
];
const ROOK_PAL: Record<string, RGB> = { L: hex("#fffaf0"), M: hex("#ece0c6"), D: hex("#b7a184"), K: hex("#1c2140"), R: hex("#d6484a"), A: hex("#8d8fa3") };
export function drawRook(p: Pen, x: number, ground: number, t: number, o: { rolling?: boolean; look?: number; joy?: number }) {
  const joy = o.joy ?? 0, hop = joy > 0 ? Math.round(Math.abs(Math.sin(joy * 8)) * 6) : 0, y = ground - 19 - hop;
  const bob = o.rolling && (t * 6) & 1 ? 1 : 0;
  p.sprite(x, y + bob, ROOK, ROOK_PAL);
  p.rect(x, y + 16, 13, 3, hex("#3a3d55")); p.rect(x + 1, y + 19, 11, 1, hex("#3a3d55"));
  for (let i = 0; i < 4; i++) p.px(x + 1 + ((i * 3 + (o.rolling ? Math.floor(t * 9) : 0)) % 12), y + 17, hex("#9a9db8"));
  const ex = x + 5 + Math.round((o.look ?? 0) * 3), glow: RGB = joy > 0 ? [255, 214, 110] : [110, 245, 220], shut = t % 4.3 < 0.14;
  if (shut) { p.raw(ex, y + 6 + bob, glow); p.raw(ex + 1, y + 6 + bob, glow); p.raw(ex + 2, y + 6 + bob, glow); }
  else if (joy > 0) for (const [i, j] of [[0, 1], [1, 0], [2, 1]]) p.raw(ex + i, y + 5 + j + bob, glow);
  else for (let j = 0; j < 2; j++) for (let i = 0; i < 3; i++) p.raw(ex + i, y + 5 + j + bob, glow);
}

type Season = "winter" | "spring" | "summer" | "autumn";
export const seasonOf = (m: number): Season => (m === 12 || m < 3 ? "winter" : m < 6 ? "spring" : m < 9 ? "summer" : "autumn");
export const LEAF: Record<Season, string[]> = {
  winter: ["#f2f6fb", "#cfd9e6", "#a9b6c9"],
  spring: ["#f7c9d4", "#e59fb4", "#b66f8d"],
  summer: ["#9cc05a", "#5f9348", "#386640"],
  autumn: ["#f5a83c", "#d9622f", "#99372f"],
};
export const GRASS: Record<Season, string[]> = {
  winter: ["#f3f7fc", "#dfe7f1", "#bccadb", "#9aabc3"],
  spring: ["#a8cb63", "#82ad53", "#5b8748", "#3e6440"],
  summer: ["#a5c25a", "#7ba04c", "#567d43", "#3a5d3c"],
  autumn: ["#cdb457", "#a89a4b", "#7b7a42", "#56593a"],
};

function hill(p: Pen, season: Season) {
  const r = rng(77), g = GRASS[season].map(hex);
  for (let x = 0; x < WORLD_W; x++) {
    const y0 = hillY(x);
    for (let y = y0; y < WORLD_H + 90; y++) {
      const v = (y - y0) / 15 + (bayer(x, y) - 0.5) * 0.9 + (y === y0 ? -0.5 : 0);
      p.px(x, y, g[clamp(Math.floor(v), 0, 3)]);
    }
    if (r() < 0.45) p.px(x, y0 - 1, g[1]);
  }
  for (let i = 0; i < 240; i++) {
    const x = (r() * WORLD_W) | 0, y = hillY(x) + 3 + ((r() * 32) | 0);
    if (season === "winter") { if (i % 4 === 0) { p.px(x, y, g[2]); p.px(x + 1, y, g[2]); } else if (i % 9 === 0) { p.px(x, y - 1, hex("#8d8364")); p.px(x, y - 2, hex("#8d8364")); } }
    else if (i % 3 === 0) p.px(x, y, hex(LEAF[season === "summer" ? "spring" : season][i % 3 ? 1 : (i / 3) % 2 | 0]));
    else { p.px(x, y, g[0]); p.px(x, y - 1, g[0]); }
  }
  // Prospect Terrace's iron fence runs along the crest, away from the people.
  const iron = hex("#2f2d38");
  for (let x = 196; x < 388; x += 4) { const y = hillY(x); p.rect(x, y - 9, 1, 9, iron); if (x % 24 === 4) { p.rect(x, y - 12, 2, 12, iron); p.px(x, y - 13, iron); } }
  for (let x = 196; x < 385; x++) { const y = hillY(x); p.px(x, y - 8, iron); p.px(x, y - 2, iron); if (season === "winter" && x % 5) p.px(x, y - 9, g[0]); }
}

function maple(p: Pen, season: Season) {
  const r = rng(9), bark = hex("#4b3940"), barkL = hex("#6d5450");
  const tips: [number, number, number][] = [];
  const limb = (x: number, y: number, ang: number, len: number, th: number, depth: number) => {
    const x1 = x + Math.cos(ang) * len, y1 = y + Math.sin(ang) * len;
    p.line(x, y, x1, y1, bark, Math.max(1, Math.round(th)));
    if (th > 3) p.line(x - th / 3, y, x1 - th / 3, y1, barkL, 1);
    if (season === "winter" && Math.abs(Math.cos(ang)) > 0.35 && depth > 1) p.line(x, y - th / 2 - 0.5, x1, y1 - th / 2 - 0.5, hex("#eef3fa"), 1);
    if (depth >= 2) tips.push([x1, y1, depth]);
    if (depth > 5) return;
    const n = depth === 0 ? 3 : 2;
    for (let i = 0; i < n; i++) limb(x1, y1, ang + (i - (n - 1) / 2) * (0.62 + r() * 0.25) + (r() - 0.5) * 0.35 - 0.03, len * (0.68 + r() * 0.16), th * 0.62, depth + 1);
  };
  limb(541, 206, -Math.PI / 2 - 0.1, 48, 11, 0);
  p.rect(534, 203, 15, 3, bark); p.rect(532, 205, 19, 2, bark);
  if (season === "winter") return;
  const pal = LEAF[season].map(hex);
  tips.sort((a, b) => b[1] - a[1]);
  for (const [x, y] of tips) {
    if (r() < 0.22) continue;
    const s = 7 + r() * 5, lit = (y - 60) / 90;
    for (let k = 0; k < s * s * 0.42; k++) {
      const a = r() * 6.3, q = Math.sqrt(r()) * s, i = Math.round(Math.cos(a) * q * 1.15), j = Math.round(Math.sin(a) * q * 0.8);
      const v = (i * 0.4 + j) / s + lit * 0.5 + (r() - 0.5) * 0.7, c = pal[v < -0.25 ? 0 : v < 0.45 ? 1 : 2];
      p.px(x + i, y + j, c); p.px(x + i + 1, y + j, c); if (k & 1) p.px(x + i, y + j + 1, c);
    }
  }
}

function telescope(p: Pen) {
  const w = hex("#f7f4ec"), s = hex("#b8bac6"), k = hex("#2b2c38"), y = hillY(462);
  p.line(461, y - 21, 452, y + 1, k); p.line(461, y - 21, 470, y + 2, k); p.line(461, y - 21, 462, y + 3, hex("#4d4e5e"));
  p.line(470, y - 19, 445, y - 36, w, 5); p.line(471, y - 17, 447, y - 33, s, 1);
  p.line(449, y - 34, 444, y - 37, k, 6); p.rect(460, y - 25, 4, 5, k);
  p.line(470, y - 19, 473, y - 21, k, 2); p.rect(472, y - 24, 2, 3, k); p.line(463, y - 28, 458, y - 32, hex("#d6484a"), 1);
}

/** A little board on the grass, mid-game. */
function chess(p: Pen) {
  const x0 = 503, y0 = hillY(510) + 6;
  p.rect(x0 - 1, y0 - 1, 22, 12, hex("#6b4630"));
  for (let j = 0; j < 5; j++) for (let i = 0; i < 10; i++) p.rect(x0 + i * 2, y0 + j * 2, 2, 2, (i + j) & 1 ? hex("#8c5d3e") : hex("#ecd9b0"));
  for (const [i, j, c, h] of [[1, 0, 1, 4], [3, 2, 0, 2], [5, 1, 1, 2], [6, 3, 0, 4], [8, 4, 0, 3], [8, 0, 1, 3], [4, 4, 0, 2]] as const) p.rect(x0 + i * 2, y0 + j * 2 - h + 2, 1 + (h > 3 ? 1 : 0), h, c ? hex("#2b2430") : hex("#fffaf0"));
}

/* --- prepare: everything that depends only on the clock ----------------------- */

type Star = { x: number; y: number; m: number; k: number };
export type Prepared = {
  view: View; ox: number; oy: number; L: Light; season: Season; ms: number;
  sky: Buf; land: Buf; front: Buf; stars: Star[]; lines: { name: string; pts: [number, number, number, number][] }[]; out: Buf; glow: { x: number; y: number } | null;
};

const BRAZIERS = Array.from({ length: 11 }, (_, i) => ({ x: 120 + i * 34, y: BASE + 12 + (i % 2) * 6 }));

export function prepare(view: View, ms: number, reuse?: Prepared): Prepared {
  const s = sun(ms), m = moon(ms), L = lightAt(s.alt, s.az < 180);
  const season = seasonOf(monthInProvidence(ms));
  treePalette = LEAF[season];
  const { w, h } = view, ox = WORLD_W - w, oy = h - WORLD_H - (view.foot ?? 0);
  const same = reuse && reuse.view.w === w && reuse.view.h === h;
  const sky = make(w, h), land = make(w, h), front = make(w, h);
  const horizon = HORIZON + oy;

  const sx = skyX(s.az) - ox, sy = skyY(s.alt) + oy, sunUp = s.alt > -1.5;
  const glowC = mix(L.sky[3], hex("#fff3c9"), 0.6);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const v = clamp(y / horizon) ** 1.25 * 3;
    const q = Math.min(17, Math.floor(v * 6 + bayer(x, y))) / 6;
    const i = Math.min(2, Math.floor(q));
    let c = mix(L.sky[i], L.sky[i + 1], q - i);
    if (s.alt > -5) {
      const d = Math.hypot(x - sx, (y - sy) * 1.25) / (s.alt < 12 ? 92 : 58);
      const g = Math.floor((1 - d) * 7 + bayer(x, y)) / 7;
      if (g > 0) c = mix(c, glowC, g * (s.alt < 12 ? 0.62 : 0.4));
    }
    put(sky, x, y, c);
  }
  // Pinprick stars are decoration; the named ones below are in their real places.
  const stars: Star[] = [], lines: Prepared["lines"] = [];
  if (L.night > 0.55) {
    const r = rng(5), fade = clamp((L.night - 0.55) / 0.45);
    for (let i = 0; i < (w * horizon) / 330; i++) put(sky, r() * w, r() * horizon * 0.94, [200, 212, 255], 0.16 + r() * 0.3 * fade);
    const at: Record<string, [number, number] | undefined> = {};
    for (const [n, [ra, dec, mag]] of Object.entries(STARS)) {
      const p = altAz(ra, dec, ms), x = Math.round(skyX(p.az) - ox), y = Math.round(skyY(p.alt) + oy);
      if (p.alt < 2) continue;
      at[n] = [x, y];
      if (x >= 0 && x < w && y >= 0) stars.push({ x, y, m: mag, k: fade });
    }
    for (const f of FIGURES) {
      const pts = f.lines.flatMap(([a, b]) => {
        const p = at[a], q = at[b];
        return p && q && Math.abs(p[0] - q[0]) < 110 ? [[...p, ...q] as [number, number, number, number]] : [];
      });
      if (pts.length > f.lines.length / 2 && pts.some((p) => p[0] > 4 && p[0] < w - 4 && p[1] > 4)) lines.push({ name: f.name, pts });
    }
  }
  if (sunUp) for (let j = -9; j <= 9; j++) for (let i = -9; i <= 9; i++) { const d = Math.hypot(i, j); if (d < 8.6) put(sky, sx + i, sy + j, d < 7.2 ? hex(s.alt < 6 ? "#fff0b0" : "#fffbe6") : hex(s.alt < 6 ? "#ffd27a" : "#fff1b8")); }
  if (m.alt > -2) {
    const mx = skyX(m.az) - ox, my = skyY(m.alt) + oy, R0 = 6.4, day = L.night < 0.4;
    for (let j = -7; j <= 7; j++) for (let i = -7; i <= 7; i++) {
      if (Math.hypot(i, j) > R0) continue;
      const half = Math.sqrt(R0 * R0 - j * j), term = half * (1 - 2 * m.lit);
      const lit = m.waxing ? i >= term : i <= -term;
      const crater = (i === -2 && j === -2) || (i === 2 && j === 1) || (i === -1 && j === 3) || (i === 1 && j === -3);
      if (lit) put(sky, mx + i, my + j, crater ? hex("#d9d2c0") : hex("#fffaea"), day ? 0.6 : 1);
      else if (!day) put(sky, mx + i, my + j, [92, 104, 150], 0.35);
    }
  }

  const far = new Pen(land, ox, oy, L, 0.66);
  for (let x = 0; x < WORLD_W; x++) {
    const a = 143 - Math.sin(x / 61) * 5 - Math.sin(x / 23 + 2) * 2.5, b = 151 - Math.sin(x / 40 + 1) * 4 - Math.sin(x / 13) * 1.2;
    far.haze = 0.72; far.rect(x, a | 0, 1, 40, hex("#5d7f9e")); far.haze = 0.5; far.rect(x, b | 0, 1, 34, hex("#4f7280"));
  }
  const lamps = city(new Pen(land, ox, oy, L), L, season === "winter");
  const lit = new Pen(land, ox, oy, L);
  for (const l of lamps) if (L.night > l.k) lit.raw(l.x, l.y, l.c, clamp((L.night - l.k) * 6, 0, 0.96));

  const pen = new Pen(front, ox, oy, L);
  hill(pen, season); maple(pen, season); pen.boost = 0.5; telescope(pen); chess(pen);
  pen.sprite(473, hillY(481) - 35, NOAH, NOAH_PAL);

  return { view, ox, oy, L, season, ms, sky, land, front, stars, lines, out: same ? reuse.out : make(w, h), glow: sunUp || m.alt > 0 ? { x: sunUp ? sx : skyX(m.az) - ox, y: 0 } : null };
}

/* --- frame ------------------------------------------------------------------ */

const CLOUDS = (() => {
  const r = rng(23);
  return Array.from({ length: 9 }, (_, i) => {
    const w = 34 + r() * 56, puffs: [number, number, number][] = [];
    for (let k = 0; k < 13; k++) { const u = k / 12, b = Math.sin(u * Math.PI); puffs.push([u * w, -b * r() * 5, 2.5 + b * (3 + r() * 6)]); }
    return { x: i * 88 + r() * 40, y: 24 + ((i * 37) % 92) + r() * 8, w, puffs, v: 0.5 + r() * 0.7 };
  });
})();

export function frame(P: Prepared, t: number, s: SceneState): Buf {
  const { out, sky, land, front, L, ox, oy, view: { w, h } } = P, d = out.d;
  d.set(sky.d);

  for (const st of P.stars) {
    const tw = 0.72 + 0.28 * Math.sin(t * 2.2 + st.x * 1.7), a = st.k * tw;
    put(out, st.x, st.y, [255, 252, 238], a);
    if (st.m < 2.3) for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) put(out, st.x + i, st.y + j, [190, 206, 255], a * (st.m < 1.2 ? 0.62 : 0.26));
  }
  if (s.figures) for (const f of P.lines) for (const [x0, y0, x1, y1] of f.pts) {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
    for (let i = 2; i < n - 1; i++) if (i % 3) put(out, Math.round(x0 + ((x1 - x0) * i) / n), Math.round(y0 + ((y1 - y0) * i) / n), [255, 214, 132], 0.72);
  }

  if (s.meteor && L.night > 0.55) {
    const m = s.meteor, head = m.k * 70;
    for (let i = 0; i < 26; i++) { const q = head - i; if (q > 0) put(out, m.x - q, m.y + q * 0.42, [255, 255, 240], (1 - i / 26) * Math.sin(m.k * Math.PI)); }
  }

  if (s.chaos) for (const [i, c] of (["#fffbe6", "#ffd27a", "#ff9d6b"] as const).entries()) {
    const a = t * (0.21 + i * 0.13) + i * 2.4, x = w * (0.5 + 0.36 * Math.sin(a) + 0.09 * Math.sin(a * 2.7 + i)), y = h * (0.24 + 0.15 * Math.cos(a * 1.31 + i) + 0.04 * Math.sin(a * 3.9)), r = 10 - i * 2;
    for (let j = -r * 3; j <= r * 3; j++) for (let k = -r * 3; k <= r * 3; k++) {
      const q = Math.hypot(k, j);
      if (q < r) put(out, x + k, y + j, hex(c)); else { const g = (1 - q / (r * 3)) * 0.55; if (g > bayer((x + k) | 0, (y + j) | 0) * 0.5) put(out, x + k, y + j, hex(c), g); }
    }
  }

  // Clouds: flat-bottomed heaps in three tones.
  const span = WORLD_W + 160, ca = 0.93 - L.night * 0.4;
  for (const c of CLOUDS) {
    const cx = Math.round(((c.x + t * c.v) % span) - 80 - ox), cy = Math.round(c.y + oy * 0.8);
    if (cx > w || cx + c.w + 12 < 0) continue;
    for (let y = cy - 18; y <= cy; y++) for (let x = Math.max(0, cx - 8); x < Math.min(w, cx + c.w + 8); x++) {
      let hit = -9;
      for (const [px, py, pr] of c.puffs) { const q = (x - cx - px) ** 2 + (y - cy - py) ** 2; if (q < pr * pr) hit = Math.max(hit, 1 - (y - (cy + py - pr)) / (pr * 2)); }
      if (hit < -8) continue;
      const v = hit + (bayer(x, y) - 0.5) * 0.3;
      put(out, x, y, L.cloud[v > 0.62 ? 0 : v > 0.25 ? 1 : 2], ca);
    }
  }

  flyers(out, L, t, ox, oy);
  if (s.boom != null) fireworks(out, s.boom, w, oy);

  const over = (b: Buf) => { const q = b.d; for (let i = 3; i < q.length; i += 4) if (q[i]) { d[i - 3] = q[i - 3]; d[i - 2] = q[i - 2]; d[i - 1] = q[i - 1]; } };
  over(land);
  train(new Pen(out, ox, oy, L), t, L);

  // The river mirrors whatever is above it, in broken rows.
  const y0 = BASE + 5 + oy;
  for (let y = y0; y < Math.min(h, y0 + 48); y++) {
    const k = y - y0, src = Math.max(0, Math.round(y0 - 6 - k * 2.1)), sh = Math.round(Math.sin(y * 1.9 + t * 1.7) * (0.6 + k * 0.09));
    for (let x = 0; x < w; x++) {
      const si = (src * w + clamp(x + sh, 0, w - 1)) * 4, i = (y * w + x) * 4, wv = Math.sin(x * 0.16 + y * 2.6 + t * 1.3) + Math.sin(x * 0.047 - y * 1.1 - t * 0.7);
      const a = wv > 1.35 ? 0.24 : 0.5;
      d[i] = d[si] + (L.water[0] - d[si]) * a; d[i + 1] = d[si + 1] + (L.water[1] - d[si + 1]) * a; d[i + 2] = d[si + 2] + (L.water[2] - d[si + 2]) * a; d[i + 3] = 255;
      if (wv > 1.72) { d[i] += 26; d[i + 1] += 24; d[i + 2] += 18; }
    }
    if (P.glow) for (let x = Math.round(P.glow.x) - 9; x < P.glow.x + 9; x++) if (Math.sin(x * 1.1 + y * 2.3 + t * 3) > 0.35) put(out, x, y, mix(L.sky[3], [255, 250, 220], 0.6), 0.45);
  }

  if (L.night < 0.35 && P.season !== "winter") crew(new Pen(out, ox, oy, L), t);

  if (L.night >= 0.35) gondola(new Pen(out, ox, oy, L), t);

  // WaterFire: braziers burn on the river once the light goes.
  for (const [n, b] of BRAZIERS.entries()) {
    const x = b.x - ox, y = b.y + oy, on = L.night > 0.42;
    for (let i = -2; i <= 2; i++) put(out, x + i, y, mul(hex("#3a3340"), L.ambient));
    put(out, x, y + 1, mul(hex("#3a3340"), L.ambient));
    if (!on) continue;
    for (let j = 0; j < 7; j++) {
      const ww = 2.4 * (1 - j / 7) + Math.sin(t * 9 + n * 2 + j) * 0.6;
      for (let i = -Math.round(ww); i <= Math.round(ww); i++) put(out, x + i + (j > 3 ? Math.round(Math.sin(t * 7 + n)) : 0), y - 1 - j, j < 2 ? [255, 240, 170] : j < 4 ? [255, 176, 64] : [240, 96, 48]);
    }
    for (let j = 2; j < 15; j++) for (let i = -3; i <= 3; i++) if (Math.sin(i * 2.1 + j * 1.7 + t * 5 + n) > 0.1 + Math.abs(i) * 0.2) put(out, x + i, y + j, [255, 150, 60], 0.62 - j * 0.035);
    const sp = (t * 0.6 + n * 0.37) % 1; put(out, x + Math.sin(sp * 9 + n) * 3, y - 8 - sp * 16, [255, 190, 90], 1 - sp);
  }

  over(front);
  const pen = new Pen(out, ox, oy, L);
  pen.boost = 0.45;
  drawRook(pen, Math.round(s.botX), hillY(s.botX + 6) + 1, t, { rolling: s.rolling, look: s.look, joy: s.joy });
  if (s.drones !== null) drones(P, s.drones, t);

  // Snow, petals, fireflies or leaves, by season.
  const N = P.season === "summer" && L.night < 0.5 ? 0 : Math.round(w * (P.season === "winter" ? 0.16 : 0.05));
  const lc = LEAF[P.season].map(hex);
  for (let i = 0; i < N; i++) {
    const a = (i * 97.13) % 1000, sp = 5 + (i % 5) * 2.2;
    if (P.season === "summer") { if (Math.sin(t * 1.6 + a) > 0.3) put(out, ((a * 7.7 + Math.sin(t * 0.4 + a) * 9) % w + w) % w, h - 12 - (a % 40), [226, 255, 130], 0.9); continue; }
    const y = (a * 3.1 + t * sp) % h, x = (((a * 5.7 + Math.sin(t * 0.7 + a) * 7 - t * 2) % w) + w) % w;
    put(out, x, y, P.season === "winter" ? mix([255, 255, 255], L.sky[1], L.night * 0.35) : mul(lc[i % 2], L.ambient), P.season === "winter" ? 0.8 : 1);
  }
  return out;
}

/** The train to Boston, along the embankment every so often. */
function train(p: Pen, t: number, L: Light) {
  const x0 = Math.round(((t + 38) % 52) * 26 - 190);
  if (x0 > WORLD_W + 10) return;
  for (let c = 0; c < 4; c++) {
    const x = x0 + c * 34, y = BASE - 10;
    p.rect(x, y, 32, 8, hex("#d5d9e2")); p.rect(x, y, 32, 1, hex("#a9afbd")); p.rect(x, y + 6, 32, 2, hex("#7a2f86")); p.rect(x + 32, y + 5, 2, 1, hex("#3c3a44"));
    for (let i = 3; i < 29; i += 4) if (L.night > 0.3) { p.raw(x + i, y + 3, WARM); p.raw(x + i + 1, y + 3, WARM); } else p.rect(x + i, y + 3, 2, 2, hex("#4a5a78"));
    if (c === 3) { p.rect(x + 28, y + 1, 4, 4, hex("#33405e")); p.raw(x + 32, y + 5, [255, 244, 190]); }
    for (const w of [4, 8, 23, 27]) p.rect(x + w, BASE - 2, 2, 2, hex("#33343f"));
  }
}

/** What's in the air: balloons and geese by day, a plane towing a banner, and lights at night. */
const BANNER = ["xxx.x.x.xxx.xx....xxx.xx..x.x.xxx", "x...x.x.x...x.x....x..x.x.x.x.x..", "xx..x.x.xx..xx.....x..xx..x.x.xx.", "x...x.x.x...x.x....x..x.x.x.x.x..", "xxx..x..xxx.x.x....x..x.x.xxx.xxx"];
function flyers(b: Buf, L: Light, t: number, ox: number, oy: number) {
  const P = (x: number, y: number, c: RGB) => put(b, Math.round(x), Math.round(y), c), day = L.night < 0.45;
  if (day) {
    for (const [i, a, z, c, d] of [[0, 330, 46, "#a3262a", "#f4ead6"], [1, 90, 30, "#e0a92e", "#2f5d8a"], [2, 480, 62, "#35633f", "#f4ead6"]] as const) {
      const x = ((a + t * (1.5 + i * 0.5)) % (WORLD_W + 60)) - 30 - ox, y = z + oy * 0.7 + Math.sin(t * 0.35 + i * 2) * 4, r = 11 - i * 2;
      for (let j = -r; j <= r + 3; j++) for (let k = -r; k <= r; k++) { const wd = j < 2 ? Math.sqrt(Math.max(0, r * r - j * j)) : r * (1 - (j - 1) / (r + 6)); if (Math.abs(k) <= wd) { const s = Math.floor(((k / Math.max(1, wd)) * 0.5 + 0.5) * 4.99); P(x + k, y + j, mul(hex(s & 1 ? d : c), mix(L.ambient, [k > r * 0.4 ? 0.8 : 1.05, 1, 1], 0.5))); } }
      for (const q of [-2, 2]) for (let j = 0; j < 4; j++) P(x + q, y + r + 4 + j, [90, 66, 50]); for (let j = 0; j < 3; j++) for (let k = -2; k <= 2; k++) P(x + k, y + r + 8 + j, mul([150, 104, 66], L.ambient));
    }
    const gx = WORLD_W + 40 - ((t * 9) % (WORLD_W + 260)) - ox, gy = 74 + oy * 0.6; for (let i = -4; i <= 4; i++) { const x = gx + Math.abs(i) * 6, y = gy + i * 4, f = Math.sin(t * 7 + i) > 0 ? -1 : 1; P(x, y, [58, 52, 60]); P(x - 1, y, [58, 52, 60]); P(x + 1, y + f, [58, 52, 60]); P(x + 2, y + f, [58, 52, 60]); }
  }
  // A little plane, with EVER TRUE behind it in daylight.
  const px = ((t * 15 + 120) % (WORLD_W + 420)) - 90 - ox, py = 24 + oy * 0.6 + Math.sin(t * 0.5) * 2;
  if (day) {
    const red: RGB = [190, 52, 44], cr: RGB = [250, 244, 230]; for (let i = 0; i < 11; i++) for (let j = 0; j < 3; j++) if (!(i === 10 && j !== 1)) P(px + i, py + j, red); for (let i = 0; i < 6; i++) P(px + 3 + i, py - 1 + (i & 1 ? 0 : 0), cr); P(px, py - 1, red); P(px, py - 2, red); P(px + 7, py, [90, 130, 160]); if (Math.sin(t * 40) > 0) { P(px + 11, py - 1, cr); P(px + 11, py + 3, cr); } else P(px + 11, py + 1, cr);
    for (let i = 1; i < 10; i++) P(px - i, py + 1, [90, 90, 100]);
    for (let x = 0; x < 39; x++) { const wy = Math.round(Math.sin(x * 0.22 - t * 4) * 1.4); for (let j = -2; j < 7; j++) P(px - 49 + x, py - 1 + j + wy, x < 1 || x > 37 ? red : cr); for (let j = 0; j < 5; j++) if (BANNER[j][x - 3] === "x") P(px - 49 + x, py - 1 + j + wy, red); }
  } else { P(px, py, [220, 226, 246]); P(px + 1, py, [220, 226, 246]); if (t % 1.1 < 0.18) P(px - 2, py, [255, 92, 80]); if ((t + 0.5) % 1.1 < 0.18) P(px + 4, py, [120, 255, 160]); }
}
/** Shells climb, burst and fall. The river picks up the light. */
const SHELLS = 14, SHELL_GAP = 0.62;
export const BOOM_LENGTH = SHELLS * SHELL_GAP + 3.4;
function fireworks(b: Buf, at: number, w: number, oy: number) {
  const hues: RGB[] = [[255, 206, 104], [255, 118, 104], [118, 240, 232], [255, 250, 232], [190, 150, 255]];
  for (let n = 0; n < SHELLS; n++) {
    const a = at - n * SHELL_GAP; if (a < 0 || a > 3.4) continue;
    const r = rng(n * 97 + 5), x = w * (0.32 + r() * 0.6), y = 28 + oy * 0.6 + r() * 46, c = hues[n % 5], c2 = hues[(n + 2) % 5];
    if (a < 0.8) { const k = 1 - (1 - a / 0.8) ** 2, yy = 160 + oy + (y - 160 - oy) * k; for (let i = 0; i < 5; i++) put(b, Math.round(x), Math.round(yy + i * 2), c, 1 - i / 5); continue; }
    const q = a - 0.8, R = 34 * (1 - Math.exp(-q * 2.3)) * (0.75 + (n % 3) * 0.18), fade = clamp(1.25 - q / 2.1);
    for (let i = 0; i < 54; i++) { const an = (i / 54) * Math.PI * 2 + n, ring = n % 3 === 1 ? 1 : 0.35 + ((i * 7) % 10) / 13, dx = Math.cos(an) * R * ring, dy = Math.sin(an) * R * ring + q * q * 5; for (let k = 0; k < 4; k++) { const z = 1 - k * 0.07; put(b, Math.round(x + dx * z), Math.round(y + dy * z - k * 0.3), i & 1 ? c : c2, fade * (1 - k / 4) * (q > 1.1 && Math.sin(q * 30 + i) > 0.2 ? 0.35 : 1)); } }
    if (q < 0.12) for (let j = -5; j <= 5; j++) for (let k = -5; k <= 5; k++) if (Math.hypot(j, k) < 5) put(b, Math.round(x + k), Math.round(y + j), [255, 255, 245], 0.9);
  }
}
/** WaterFire has gondolas. */
function gondola(p: Pen, t: number) {
  const x = Math.round(WORLD_W + 20 - ((t * 4 + 190) % (WORLD_W + 80))), y = BASE + 20 + Math.round(Math.sin(t * 0.9) * 0.6), k = hex("#2a2230"), lean = Math.round(Math.sin(t * 1.3) * 2);
  p.rect(x + 2, y, 30, 2, k); p.rect(x + 5, y + 2, 24, 1, k); p.rect(x, y - 3, 2, 4, k); p.rect(x - 1, y - 4, 2, 1, hex("#d9b25a")); p.rect(x + 31, y - 2, 2, 3, k); p.rect(x + 11, y - 1, 9, 1, hex("#a3262a"));
  p.rect(x + 13, y - 4, 2, 3, hex("#7b4a62")); p.px(x + 13, y - 5, hex("#e8b795")); p.rect(x + 16, y - 4, 2, 3, hex("#3f5a86")); p.px(x + 16, y - 5, hex("#e8b795"));
  p.rect(x + 26, y - 8, 2, 4, hex("#f0ead8")); p.rect(x + 26, y - 4, 2, 4, k); p.px(x + 26, y - 9, hex("#e8b795")); p.rect(x + 25, y - 10, 4, 1, hex("#d9b25a")); p.line(x + 28, y - 7, x + 31 + lean, y + 5, hex("#c9a36a"));
  p.raw(x + 3, y - 2, [255, 214, 120]); p.raw(x + 3, y - 3, [255, 240, 180]);
}

/** An eight out for practice. */
function crew(p: Pen, t: number) {
  const s = (t * 0.55) % 1, x = Math.round(((t * 7 + s * 3 + 60) % (WORLD_W + 80)) - 60), y = BASE + 17, stroke = Math.round(Math.sin(s * Math.PI * 2) * 3);
  p.rect(x, y, 46, 1, hex("#f3ead6")); p.rect(x + 3, y + 1, 40, 1, hex("#7b2b22"));
  for (let i = 0; i < 8; i++) {
    const a = x + 6 + i * 4 - (stroke > 0 ? 1 : 0);
    p.rect(a, y - 3, 2, 3, hex("#6b2a20")); p.px(a, y - 4, hex("#e8b795"));
    p.line(a + 1, y, a + 1 + stroke, y + (i & 1 ? 5 : 4), hex("#e6d7b4")); if (s < 0.5) p.raw(a + 1 + stroke, y + (i & 1 ? 6 : 5), [240, 248, 250], 0.7);
  }
  p.rect(x + 41, y - 3, 2, 3, hex("#2b2c38")); p.px(x + 41, y - 4, hex("#e8b795"));
}

/* --- drone show -------------------------------------------------------------- */

const N = 72;
const fromBitmap = (rows: string[]) => {
  const pts: [number, number][] = [];
  rows.forEach((r, j) => [...r].forEach((c, i) => { if (c === "x") pts.push([(i / (r.length - 1)) * 2 - 1, (j / (rows.length - 1)) * 2 - 1]); }));
  return Array.from({ length: N }, (_, i) => pts[Math.floor((i * pts.length) / N) % pts.length]);
};
const SHAPES: ((t: number) => [number, number][])[] = [
  // A trefoil knot, turning.
  (t) => Array.from({ length: N }, (_, i) => { const a = (i / N) * Math.PI * 2, x = Math.sin(a) + 2 * Math.sin(2 * a), y = Math.cos(a) - 2 * Math.cos(2 * a), z = -Math.sin(3 * a) * 1.4, c = Math.cos(t * 0.9), s = Math.sin(t * 0.9); return [(x * c + z * s) / 3, y / 3]; }),
  ...[
    [".....x.x....", "....xxxxx...", "...x.....x..", "..x..x....x.", ".x........x.", "x.........x.", "x..xxx....x.", ".xx...x...x.", ".....x....x.", "....x....x..", "...x.....x..", "..xxxxxxxxx.", ".x.........x", ".xxxxxxxxxxx"],
    ["xx..xxx..xx", "xx..x.x..xx", "xxxxx.xxxxx", "x.........x", ".xxxxxxxxx.", "..x.....x..", "..x..x..x..", "..x..x..x..", "..x.....x..", ".x.......x.", "xxxxxxxxxxx", "xxxxxxxxxxx"],
  ].map((b) => { const pts = fromBitmap(b); return () => pts; }),
  // A ringed planet.
  (t) => Array.from({ length: N }, (_, i) => { const a = (i / N) * Math.PI * 4 + t * 0.5; if (i < 34) return [Math.cos(a) * 0.5, Math.sin(a) * 0.5]; const x = Math.cos(a) * 1.15, y = Math.sin(a) * 0.3; return [x * 0.94 + y * 0.34, y * 0.94 - x * 0.34]; }),
];
const HOLD = 6, MOVE = 2.4;
export const SHOW_LENGTH = 3 + SHAPES.length * (HOLD + MOVE) + 3;
const ease = (k: number) => k * k * (3 - 2 * k);
function drones(P: Prepared, at: number, t: number) {
  const { ox, oy, L, out } = P, cx = Math.max(P.view.w < 300 ? 400 : 392, ox + 60) - ox, cy = 70 + oy, home = (i: number): [number, number] => [448 + (i % 12) - ox, 196 + oy - ((i / 12) | 0)];
  const step = HOLD + MOVE, k = (at - 3) / step, n = Math.floor(k), f = clamp(((k - n) * step - HOLD) / MOVE);
  const place = (j: number, i: number): [number, number] => { if (j < 0 || j >= SHAPES.length) return home(i); const [x, y] = SHAPES[j](t)[i]; return [cx + x * 33, cy + y * 33]; };
  const from = at < 3 ? -1 : n, to = at < 3 ? 0 : n + 1, e = at < 3 ? at / 3 : f;
  const A = SHAPES[from]?.(t), B = SHAPES[to]?.(t);
  for (let i = 0; i < N; i++) {
    const a = A ? [cx + A[i][0] * 33, cy + A[i][1] * 33] : place(from, i), b = B ? [cx + B[i][0] * 33, cy + B[i][1] * 33] : place(to, i), q = ease(clamp(e * 1.35 - (i / N) * 0.35));
    const x = a[0] + (b[0] - a[0]) * q, y = a[1] + (b[1] - a[1]) * q + Math.sin(t * 3 + i) * 0.4;
    const h = (i / N + t * 0.06) % 1, c: RGB = h < 0.33 ? [118, 240, 232] : h < 0.66 ? [255, 206, 104] : [255, 128, 112];
    if (L.night > 0.3) { put(out, x, y, c); for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) put(out, x + u, y + v, c, 0.3); }
    else { put(out, x, y, [28, 32, 66]); put(out, x + 1, y, [28, 32, 66]); }
  }
}

/** Where the clickable things are, in view pixels. */
export function hotspots(P: Prepared, botX: number) {
  const { ox, oy } = P;
  return {
    bot: { x: botX - ox - 4, y: hillY(botX + 6) - 24 + oy, w: 21, h: 27 },
    telescope: { x: 441 - ox, y: hillY(462) - 41 + oy, w: 34, h: 45 },
    chess: { x: 500 - ox, y: hillY(510) + 2 + oy, w: 28, h: 18 },
  };
}

/* --- Boston, at the foot of the page --------------------------------------- */

export function boston(w: number, h: number, ms: number, t: number, bot: { x: number; rolling: boolean; look: number; joy: number }): Buf {
  const b = make(w, h), L = lightAt(sun(ms).alt, false), season = seasonOf(monthInProvidence(ms)), g = GRASS[season].map(hex), p = new Pen(b, 0, 0, L), r = rng(12), base = h - 21, snow = season === "winter";
  const lit = L.night > 0.3, cx = w >> 1;
  const tower = (x: number, y: number, tw: number, c: string, dx = 3, dy = 4, share = 0.5) => {
    const col = hex(c); p.rect(x, y, tw, base - y, col); p.rect(x + tw - Math.max(2, (tw * 0.25) | 0), y, Math.max(2, (tw * 0.25) | 0), base - y, mul(col, [0.76, 0.76, 0.84]));
    if (snow) p.rect(x, y, tw, 1, hex("#f4f7fb"));
    for (let j = y + 3; j < base - 2; j += dy) for (let i = x + 2; i < x + tw - 1; i += dx) { const on = r() < share; if (lit && on) p.raw(i, j, r() < 0.2 ? COOL : WARM); else p.px(i, j, mul(col, [0.6, 0.62, 0.72])); }
  };
  p.haze = 0.4; for (let x = -6; x < w; x += 9 + r() * 14) tower(x | 0, base - ((8 + r() * 14) | 0), (9 + r() * 10) | 0, ["#a98b80", "#9a9aa8", "#b79f8b"][(r() * 3) | 0], 3, 4, 0.3);
  p.haze = 0.1; p.boost = 0.3;
  tower(cx - 96, base - 49, 17, "#8c96a8", 2, 3, 0.4); p.rect(cx - 92, base - 53, 9, 4, hex("#6f788b")); p.rect(cx - 88, base - 62, 1, 9, hex("#5a6072")); // the Pru
  { const x = cx - 62; for (let i = 0; i < 15; i++) p.rect(x + i, base - 55 + (i >> 2), 1, 55 - (i >> 2), hex(i < 10 ? "#86aecb" : "#5f86a8")); for (let j = 0; j < 50; j += 3) for (let i = 1; i < 14; i += 3) if (lit && r() < 0.25) p.raw(x + i, base - 48 + j, COOL); } // the Hancock
  tower(cx - 36, base - 30, 19, "#b98b6d"); tower(cx - 12, base - 37, 16, "#97a0ae", 2, 3);
  { const x = cx + 14, c = hex("#d9c8a6"), d = hex("#a99a80"); p.rect(x, base - 36, 12, 36, c); p.rect(x + 8, base - 36, 4, 36, d); p.rect(x - 4, base - 9, 20, 9, c); p.rect(x + 4, base - 32, 4, 4, lit ? hex("#fff3c0") : hex("#f7f4ec")); for (let i = 0; i < 9; i++) { const q = Math.round((1 - i / 9) * 5); p.rect(x + 6 - q, base - 37 - i, q * 2, 1, hex("#7c8f86")); } p.rect(x + 6, base - 50, 1, 5, hex("#7c8f86")); } // the Custom House
  { const x = cx - 124; p.rect(x, base - 9, 26, 9, hex("#a4553f")); p.rect(x + 8, base - 13, 10, 4, hex("#efe6d2")); for (let j = 0; j < 6; j++) { const q = Math.round(5.4 * Math.sqrt(1 - (j / 6.2) ** 2)); p.rect(x + 13 - q, base - 14 - j, q * 2, 1, hex(j < 4 ? "#e2b23f" : "#f5d57a")); } p.rect(x + 13, base - 22, 1, 3, hex("#e2b23f")); } // the State House dome
  p.haze = 0;
  for (let x = -4; x < w; x += 9) if (x < cx + 30 || x > cx + 176) { const q = 9 + ((r() * 5) | 0), c = hex(["#a5533e", "#8c4637", "#b0654a"][(r() * 3) | 0]); p.rect(x, base - q, 9, q, c); p.rect(x, base - q, 9, 1, snow ? hex("#f4f7fb") : mul(c, [0.7, 0.7, 0.75])); for (const [i, j] of [[2, 3], [5, 3], [2, 6], [5, 6]]) if (lit && r() < 0.55) p.raw(x + i, base - q + j, WARM); else p.px(x + i, base - q + j, hex("#4b2f33")); }
  p.boost = 0.75;
  // The Zakim.
  const cable = hex(lit ? "#c9d2f5" : "#f7f6f2"), mast = hex("#e9e3d6"), deck = base - 6;
  p.rect(cx + 32, deck, 146, 3, hex("#8b8f9c")); p.rect(cx + 32, deck, 146, 1, hex("#c6c9d2"));
  for (const mx of [cx + 72, cx + 138]) {
    for (let i = 1; i <= 8; i++) { p.line(mx, base - 46 + i * 2, mx - i * 4, deck, cable); p.line(mx, base - 46 + i * 2, mx + i * 4, deck, cable); }
    p.rect(mx - 1, base - 56, 3, 26, mast); for (let i = 0; i < 26; i++) { const q = Math.round(i * 0.22); p.rect(mx - 1 - q, base - 31 + i, 2, 1, mast); p.rect(mx + 1 + q, base - 31 + i, 2, 1, mul(mast, [0.8, 0.8, 0.86])); }
    if (lit) for (let i = 0; i < 4; i++) p.raw(mx, base - 56 + i * 6, [120, 160, 255]);
  }
  p.boost = 0.35; p.rect(0, base, w, 10, hex(snow ? "#aeb4c2" : "#8d8884"));
  // The Green Line rolls by.
  const tx = Math.round(((t * 24) % (w + 240)) - 90);
  for (let c = 0; c < 2; c++) { const x = tx + c * 31, y = base - 1; p.rect(x, y - 1, 29, 8, hex("#2f8a57")); p.rect(x, y + 4, 29, 2, hex("#eceae0")); for (let i = 2; i < 27; i += 5) if (lit) { p.rect(x + i, y + 1, 3, 2, hex("#fff3c0")); } else p.rect(x + i, y + 1, 3, 2, hex("#dfeaf0")); p.rect(x + 14, y - 4, 1, 3, hex("#3c3a44")); }
  p.rect(0, base + 7, w, 2, hex("#6f6a70"));
  for (let x = 0; x < w; x++) { const y0 = base + 9 + Math.round(Math.sin(x / 19)); for (let y = y0; y < h; y++) p.px(x, y, g[clamp(Math.floor((y - y0) / 4 + (bayer(x, y) - 0.5) * 0.9), 0, 3)]); }
  p.boost = 0.4; drawRook(p, Math.round(bot.x), h - 3, t, bot);
  return b;
}

/* --- the Van Wickle Gates --------------------------------------------------- */

/** open runs from 0 (shut) to 1. They open inward for new students and outward at graduation. */
export function gates(w: number, h: number, ms: number, open: number): Buf {
  const b = make(w, h), L = lightAt(sun(ms).alt, false), season = seasonOf(monthInProvidence(ms)), p = new Pen(b, 0, 0, L), cx = w >> 1, gy = h - 7, snow = season === "winter", lit = L.night > 0.3;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = Math.min(2.99, (y / h) * 3 + bayer(x, y) * 0.3), i = v | 0; p.raw(x, y, mix(L.sky[i], L.sky[i + 1], v - i)); }
  // University Hall, across the green.
  p.boost = 0.3; p.haze = 0.22; const br = hex("#a4523d");
  p.rect(cx - 62, gy - 36, 124, 32, br); p.rect(cx - 63, gy - 38, 126, 2, hex("#efe6d2")); p.rect(cx - 16, gy - 40, 32, 36, br); for (let i = 0; i < 8; i++) p.rect(cx - 16 + i * 2, gy - 41 - i, 32 - i * 4, 1, hex("#efe6d2"));
  p.rect(cx - 4, gy - 57, 8, 9, hex("#f7f2e4")); p.rect(cx - 3, gy - 61, 6, 4, hex("#f7f2e4")); p.rect(cx - 1, gy - 65, 2, 4, hex("#8fa38f"));
  for (let j = 0; j < 4; j++) for (let i = -56; i < 58; i += 8) { const wy = gy - 33 + j * 7; p.rect(cx + i, wy, 3, 4, hex("#efe6d2")); if (lit && (i * 7 + j * 5) % 3) p.raw(cx + i + 1, wy + 1, WARM); else p.px(cx + i + 1, wy + 1, hex("#3f3a4c")); }
  p.haze = 0; const gr = GRASS[season].map(hex);
  for (let y = gy - 4; y < h; y++) for (let x = 0; x < w; x++) p.px(x, y, gr[clamp(Math.floor((y - gy + 4) / 4 + bayer(x, y) * 0.9), 0, 3)]);
  for (let y = gy - 4; y < h; y++) { const q = 7 + (y - gy + 4) * 3; p.rect(cx - q, y, q * 2, 1, hex(snow ? "#dcd6d2" : "#b98f7c")); }
  const iron = hex("#26242f"), gold = hex("#d8a63c");
  const fence = (x0: number, x1: number) => { for (let x = x0; x < x1; x += 4) { p.rect(x, gy - 30, 1, 30, iron); p.px(x, gy - 31, gold); } p.rect(x0, gy - 26, x1 - x0, 1, iron); p.rect(x0, gy - 5, x1 - x0, 1, iron); };
  fence(0, cx - 92); fence(cx + 93, w);
  // Each leaf turns on its hinge, so it narrows as it opens.
  const leaf = (hinge: number, dir: 1 | -1, full: number) => {
    const width = Math.max(3, Math.round(full * Math.cos(open * 1.38)));
    for (let i = 0; i <= 8; i++) { const x = hinge + dir * Math.round((i / 8) * width), up = Math.round(Math.sin((i / 8) * Math.PI * 0.5) * 8); p.rect(x, gy - 42 - up, 1, 42 + up, iron); p.px(x, gy - 43 - up, gold); }
    for (const y of [38, 22, 6]) p.rect(Math.min(hinge, hinge + dir * width), gy - y, width, 1, iron);
    for (let i = 0; i < 3; i++) { const x = hinge + dir * Math.round(((i + 0.5) / 3) * width); p.rect(x - 1, gy - 31, 2, 2, gold); p.rect(x - 1, gy - 14, 2, 2, iron); }
  };
  leaf(cx - 34, 1, 33); leaf(cx + 34, -1, 33);
  for (const [x, top] of [[cx - 44, 58], [cx + 35, 58], [cx - 92, 42], [cx + 83, 42]] as const) {
    p.rect(x, gy - top, 10, top, hex("#9c4a36")); p.rect(x + 7, gy - top, 3, top, hex("#743528"));
    for (let j = 3; j < top; j += 4) p.rect(x + ((j >> 2) & 1), gy - j, 8, 1, hex("#7f3b2c"));
    p.rect(x - 1, gy - top - 3, 12, 3, hex(snow ? "#f4f7fb" : "#e6dcc6")); p.rect(x - 1, gy - 4, 12, 4, hex("#cbbca8")); p.rect(x + 3, gy - top - 8, 4, 5, lit ? hex("#fff3c0") : hex("#e6dcc6"));
    if (lit) p.raw(x + 4, gy - top - 7, [255, 240, 180]);
  }
  for (const s of [-1, 1]) { const x0 = s < 0 ? cx - 82 : cx + 45; for (let x = x0; x < x0 + 38; x += 4) { p.rect(x, gy - 34, 1, 34, iron); p.px(x, gy - 35, gold); } p.rect(x0, gy - 30, 38, 1, iron); p.rect(x0, gy - 5, 38, 1, iron); }
  // The arch over the middle.
  for (let i = -34; i <= 34; i++) { const y = Math.round(Math.sqrt(1 - (i / 36) ** 2) * 16); p.rect(cx + i, gy - 56 - y, 1, 2, iron); if (i % 6 === 0) p.rect(cx + i, gy - 56 - y, 1, Math.max(1, y - 2), iron); }
  p.rect(cx - 5, gy - 82, 11, 11, gold); p.rect(cx - 4, gy - 81, 9, 9, hex("#f7f2e4")); p.rect(cx - 1, gy - 81, 3, 9, hex("#c23a32")); p.rect(cx - 4, gy - 78, 9, 3, hex("#c23a32"));
  return b;
}
