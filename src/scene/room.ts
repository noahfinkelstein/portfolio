/* My room, more or less as it is. Drawn into the same kind of buffer as the
   hero; the window shows the real sky and the monitor shows this site. */
import { drawRook, frame, hex, lightAt, make, mix, mul, Pen, prepare, put, rng, bayer, type Buf, type RGB } from "./render";
import { moon, sun } from "./sky";

export const ROOM_W = 500, ROOM_H = 190;
const FLOOR = 142;
export type RoomState = { lamp: boolean; ms: number; clock: string; hot: string; darts: [number, number][] };
/** Clickable things: [x, y, width, height]. */
export const SPOTS: Record<string, [number, number, number, number]> = {
  films: [22, 28, 56, 40], telescope: [112, 24, 62, 104], darts: [186, 50, 30, 30], lamp: [218, 34, 18, 110], books: [240, 26, 54, 118], site: [310, 62, 66, 44], chess: [376, 92, 34, 16], latin: [436, 24, 28, 34], trophies: [428, 62, 44, 34],
};

let shot: { at: number; buf: Buf } | null = null;
function monitor(ms: number) {
  if (!shot || Math.abs(shot.at - ms) > 60000) {
    const f = frame(prepare({ w: 448, h: 240 }, ms), 4, { figures: false, botX: 410, botDir: 1, rolling: false, look: 0, joy: 0, meteor: null, drones: null, chaos: false });
    const b = make(56, 30);
    for (let y = 0; y < 30; y++) for (let x = 0; x < 56; x++) { const i = ((y * 8 + 4) * 448 + x * 8 + 4) * 4; put(b, x, y, [f.d[i], f.d[i + 1], f.d[i + 2]]); }
    shot = { at: ms, buf: b };
  }
  return shot.buf;
}

const FONT: Record<string, string[]> = { "0": ["xxx", "x.x", "x.x", "x.x", "xxx"], "1": [".x.", "xx.", ".x.", ".x.", "xxx"], "2": ["xxx", "..x", "xxx", "x..", "xxx"], "3": ["xxx", "..x", ".xx", "..x", "xxx"], "4": ["x.x", "x.x", "xxx", "..x", "..x"], "5": ["xxx", "x..", "xxx", "..x", "xxx"], "6": ["xxx", "x..", "xxx", "x.x", "xxx"], "7": ["xxx", "..x", ".x.", ".x.", ".x."], "8": ["xxx", "x.x", "xxx", "x.x", "xxx"], "9": ["xxx", "x.x", "xxx", "..x", "xxx"], ":": [".", "x", ".", "x", "."] };

export function room(s: RoomState, t: number): Buf {
  const b = make(ROOM_W, ROOM_H), sky = lightAt(sun(s.ms).alt, sun(s.ms).az < 180), day = 1 - sky.night;
  const amb: RGB = s.lamp ? [1, 0.97, 0.92] : mix([0.36, 0.42, 0.66], [0.8, 0.84, 0.92], day);
  const p = new Pen(b, 0, 0, { ...sky, ambient: amb, night: 0 });
  const wall = hex("#7fa3b2"), wood = hex("#d9a766"), woodD = hex("#b5814a"), trim = hex("#f3efe6"), trimD = hex("#cfc9bf"), ink = hex("#23242f");
  // Walls, moulding, floorboards.
  for (let y = 0; y < FLOOR; y++) for (let x = 0; x < ROOM_W; x++) p.px(x, y, mix(wall, hex("#5f8494"), ((y / FLOOR) * 3 + bayer(x, y) * 0.8 | 0) / 5));
  p.rect(0, 0, ROOM_W, 5, hex("#e9e4da")); p.rect(0, 5, ROOM_W, 1, trimD); p.rect(0, FLOOR - 7, ROOM_W, 7, trim); p.rect(0, FLOOR - 7, ROOM_W, 1, trimD);
  for (let y = FLOOR; y < ROOM_H; y++) for (let x = 0; x < ROOM_W; x++) { const row = ((y - FLOOR) / 8) | 0, seam = (y - FLOOR) % 8 === 0 || (x + row * 37) % 71 === 0; p.px(x, y, seam ? hex("#a8713a") : mix(hex("#cf9850"), hex("#b98243"), ((x * 7 + row * 13) % 11) / 14)); }
  if (s.lamp) for (let y = 6; y < 120; y++) for (let x = 170; x < 290; x++) { const d = Math.hypot(x - 227, (y - 30) * 0.9) / 58, g = Math.floor((1 - d) * 5 + bayer(x, y)) / 5; if (g > 0) p.raw(x, y, [255, 240, 200], Math.min(0.5, g * 0.4)); }

  // Bed, made for the occasion.
  for (let i = 0; i < 11; i++) p.rect(6 + i * 8, 84, 4, 34, woodD); p.rect(2, 78, 94, 7, wood); p.rect(2, 78, 94, 1, hex("#efc68c")); p.rect(2, 78, 5, 66, wood); p.rect(91, 78, 5, 66, wood);
  p.rect(8, 112, 106, 24, hex("#8fb3d6")); p.rect(8, 130, 106, 8, hex("#6f93bb")); p.rect(8, 138, 108, 7, wood); p.rect(110, 116, 6, 32, wood); p.rect(110, 116, 6, 1, hex("#efc68c")); p.rect(8, 145, 3, 4, woodD);
  p.rect(14, 100, 32, 13, hex("#f0e9da")); p.rect(14, 110, 32, 3, hex("#d6cbb5")); p.rect(50, 110, 60, 24, hex("#ece4d2")); p.rect(50, 110, 60, 2, hex("#fbf6ea")); for (let i = 0; i < 5; i++) p.line(54 + i * 11, 114, 60 + i * 11, 131, hex("#d3c8b1"));

  // Over the bed, a framed screen running an old film leader.
  p.rect(22, 28, 56, 40, ink); p.rect(25, 31, 50, 34, hex("#e6e1d3"));
  { const n = 5 - (Math.floor(t) % 5), a = (t % 1) * Math.PI * 2; for (let y = 32; y < 64; y++) for (let x = 26; x < 74; x++) { const ang = (Math.atan2(x - 50, 48 - y) + Math.PI * 2) % (Math.PI * 2); const g = ang < a ? 120 : 168; p.raw(x, y, [g + 8, g + 4, g - 6]); } for (let i = 0; i < 90; i++) { const q = (i / 90) * 6.283; p.raw(50 + Math.cos(q) * 14, 48 + Math.sin(q) * 14, [240, 236, 224]); p.raw(50 + Math.cos(q) * 11, 48 + Math.sin(q) * 11, [240, 236, 224]); } p.line(26, 48, 73, 48, hex("#55524a")); p.line(50, 32, 50, 63, hex("#55524a")); FONT[String(n)].forEach((r, j) => [...r].forEach((c, i) => { if (c === "x") for (let u = 0; u < 3; u++) for (let v = 0; v < 3; v++) p.raw(46 + i * 3 + u, 41 + j * 3 + v, [26, 26, 30]); })); const sc = (t * 7) % 48; p.line(26 + sc, 32, 26 + sc, 63, hex("#f4f0e4")); }

  // Window with the blinds up, and the telescope pointed out of it.
  p.rect(118, 20, 54, 82, trim); p.rect(118, 20, 54, 2, hex("#ffffff")); p.rect(114, 102, 62, 4, trim); p.rect(114, 105, 62, 1, trimD); p.rect(124, 26, 42, 72, ink);
  for (let y = 27; y < 97; y++) for (let x = 125; x < 165; x++) { const v = Math.min(2.99, ((y - 27) / 70) * 2.7 + bayer(x, y) * 0.3), i = v | 0; p.raw(x, y, mix(sky.sky[i], sky.sky[i + 1], v - i)); }
  if (sky.night > 0.5) { const r = rng(8); for (let i = 0; i < 34; i++) p.raw(126 + r() * 38, 28 + r() * 58, [230, 236, 255], 0.35 + 0.5 * Math.abs(Math.sin(t * 1.3 + i))); const m = moon(s.ms); if (m.alt > 0) for (let j = -5; j <= 5; j++) for (let i = -5; i <= 5; i++) if (Math.hypot(i, j) < 5.2) { const half = Math.sqrt(27 - j * j), term = half * (1 - 2 * m.lit); if (m.waxing ? i >= term : i <= -term) p.raw(152 + i, 42 + j, [255, 250, 232]); } }
  for (let x = 125; x < 165; x++) { const y = 90 - Math.round(Math.abs(Math.sin(x * 0.7)) * 3 + (x % 9 === 0 ? 5 : 0)); for (let j = y; j < 97; j++) p.raw(x, j, mul(hex("#7a4038"), sky.ambient)); if (sky.night > 0.3 && x % 3 === 0) p.raw(x, y + 3, [255, 214, 132]); }
  p.rect(124, 61, 42, 2, trim); p.rect(124, 26, 42, 5, hex("#d9d0bf")); p.rect(124, 30, 42, 1, hex("#b9ae9b"));
  p.line(140, 114, 131, 146, ink); p.line(140, 114, 149, 147, ink); p.line(140, 114, 141, 149, hex("#4d4e5e")); p.line(130, 124, 154, 100, hex("#f7f4ec"), 7); p.line(133, 126, 156, 103, hex("#b8bac6"), 1); p.line(152, 102, 157, 97, ink, 8); p.rect(137, 110, 6, 6, ink); p.line(130, 124, 126, 126, ink, 3); p.rect(125, 122, 2, 4, ink);


  // Radiator under the dartboard.
  for (let i = 0; i < 7; i++) { p.rect(184 + i * 5, 106, 4, 34, hex("#efece4")); p.rect(187 + i * 5, 106, 1, 34, trimD); } p.rect(183, 104, 36, 3, hex("#fbf9f3")); p.rect(184, 140, 3, 5, trimD); p.rect(214, 140, 3, 5, trimD);
  for (let j = -14; j <= 14; j++) for (let i = -14; i <= 14; i++) { const d = Math.hypot(i, j); if (d > 14) continue; const seg = Math.floor(((Math.atan2(i, -j) / Math.PI) * 10 + 20.5) % 20) & 1; const ring = (d > 7 && d < 8.4) || (d > 11 && d < 12.3); p.px(201 + i, 65 + j, d > 12.3 ? ink : d < 1.4 ? hex("#c8383a") : d < 2.6 ? hex("#3d8a55") : ring ? hex(seg ? "#c8383a" : "#3d8a55") : seg ? hex("#22222a") : hex("#efe3c8")); }
  for (const [dx, dy] of s.darts.length ? s.darts : [[-0.2, 0.1], [0.42, -0.3], [0.1, -0.62]]) { const x = 201 + dx * 12, y = 65 + dy * 12; p.line(x, y, x + 4, y - 3, hex("#c9ccd6")); p.rect(x + 4, y - 5, 3, 3, hex("#e2574c")); }

  // Floor lamp.
  p.rect(226, 38, 2, 104, hex("#e9e6de")); p.rect(220, 142, 14, 3, hex("#cfccc4")); for (let i = 0; i < 5; i++) p.rect(219 + i, 32 + i, 16 - i * 2, 1, hex("#fbf9f3")); if (s.lamp) { p.raw(224, 31, [255, 246, 210]); for (let i = 220; i < 234; i++) p.raw(i, 31, [255, 246, 210]); }

  // The bookshelf.
  p.rect(240, 40, 54, 104, hex("#e6cfa3")); p.rect(243, 43, 48, 98, hex("#b99c6d")); const r = rng(31), spines = ["#c23a32", "#e9b83c", "#2f5d8a", "#efe6d2", "#2b2c38", "#4d7a53", "#d9702f", "#6d4a86", "#8fb3d6", "#f2d24b"];
  for (let k = 0; k < 5; k++) { const y1 = 60 + k * 20; let x = 244; while (x < 289) { const w = 2 + ((r() * 3) | 0), h = 11 + ((r() * 5) | 0), c = hex(spines[(r() * 10) | 0]); if (r() < 0.07) { x += 3; continue; } if (x + w > 291) break; const out = s.hot === "books" && ((x * 7 + k) % 9) < 2 ? 2 : 0; p.rect(x, y1 - h - out, w, h, c); p.rect(x + w - 1, y1 - h - out, 1, h, mul(c, [0.72, 0.72, 0.76])); if (w > 2) p.rect(x, y1 - h + 3 - out, w - 1, 1, hex("#f3ead6")); x += w; } p.rect(241, y1, 52, 2, hex("#f0dcb4")); p.rect(243, y1 + 2, 48, 1, hex("#8f7750")); }
  p.rect(274, 30, 9, 10, hex("#3a3c4a")); for (const [i, j] of [[-3, -3], [-1, -6], [2, -7], [5, -5], [8, -3], [10, 1], [11, 5], [-4, 1], [4, -2]]) p.rect(276 + i, 30 + j, 4, 3, hex((i + j) & 1 ? "#6fae52" : "#4d8a43")); p.rect(256, 34, 7, 6, ink); p.rect(263, 35, 2, 3, ink); p.rect(258, 36, 3, 2, hex("#d9702f"));

  // Desk, monitor, keyboard, chair and a chess set.
  p.rect(306, 116, 116, 5, wood); p.rect(306, 116, 116, 1, hex("#efc68c")); p.rect(310, 121, 5, 30, woodD); p.rect(413, 121, 5, 30, woodD); p.rect(376, 121, 36, 9, hex("#c79452")); p.rect(392, 125, 4, 2, ink);
  p.rect(312, 64, 62, 37, ink); { const m = monitor(s.ms); for (let y = 0; y < 30; y++) for (let x = 0; x < 56; x++) { const i = (y * 56 + x) * 4; p.raw(315 + x, 67 + y, [m.d[i], m.d[i + 1], m.d[i + 2]]); } } p.rect(340, 101, 6, 11, ink); p.rect(330, 112, 26, 3, ink);
  p.rect(318, 113, 34, 3, hex("#2b2c38")); for (let i = 0; i < 15; i++) { const q = (i / 15 + t * 0.25) % 1; p.raw(320 + i * 2, 113, [140 + 110 * Math.sin(q * 6.28), 170 + 80 * Math.sin(q * 6.28 + 2), 200 + 55 * Math.sin(q * 6.28 + 4)]); } p.rect(360, 113, 6, 3, ink); p.raw(362, 113, [90, 230, 220]);
  p.rect(380, 113, 26, 3, hex("#6b4630")); for (let i = 0; i < 12; i++) p.rect(381 + i * 2, 113, 2, 1, i & 1 ? hex("#8c5d3e") : hex("#ecd9b0"));
  for (const [x, h, c] of [[382, 6, 0], [386, 4, 0], [389, 8, 0], [394, 5, 1], [398, 9, 1], [402, 4, 1]] as const) { const col = c ? hex("#2b2430") : hex("#fffaf0"); p.rect(x, 113 - h, 2, h, col); p.rect(x - 1, 112, 4, 1, col); if (h > 7) p.rect(x - 1, 113 - h + 1, 4, 1, col); }
  p.rect(352, 118, 24, 24, hex("#30323f")); for (let i = 0; i < 5; i++) p.rect(354, 121 + i * 4, 20, 1, hex("#484b5c")); p.rect(350, 142, 28, 5, hex("#3b3d4c")); p.rect(363, 147, 3, 9, ink); p.line(364, 156, 353, 161, ink, 2); p.line(364, 156, 376, 161, ink, 2); p.rect(351, 161, 4, 3, ink); p.rect(375, 161, 4, 3, ink); p.rect(363, 158, 4, 4, ink);

  // Dresser with trophies and a globe, and the Latin certificate.
  p.rect(426, 96, 48, 52, wood); p.rect(424, 94, 52, 3, hex("#efc68c")); for (let i = 0; i < 4; i++) { p.rect(428, 100 + i * 12, 44, 10, hex("#e2b375")); p.rect(428, 109 + i * 12, 44, 1, woodD); p.rect(437, 104 + i * 12, 3, 2, woodD); p.rect(460, 104 + i * 12, 3, 2, woodD); }
  for (const [x, h, c] of [[432, 26, "#2f5dc0"], [441, 20, "#8a5b3c"], [449, 29, "#c23a32"]] as const) { p.rect(x - 1, 91, 8, 3, hex("#f3efe6")); p.rect(x + 1, 94 - h + 11, 4, h - 14, hex(c)); p.rect(x + 1, 94 - h + 3, 4, 7, hex("#e2b23f")); p.rect(x + 2, 94 - h, 2, 3, hex("#f5d57a")); p.line(x + 5, 94 - h + 4, x + 7, 94 - h - 1, hex("#e2b23f")); if (Math.sin(t * 2 + x) > 0.93) p.raw(x + 2, 94 - h, [255, 255, 240]); }
  for (let j = -5; j <= 5; j++) for (let i = -5; i <= 5; i++) if (Math.hypot(i, j) < 5.3) p.px(466 + i, 85 + j, Math.sin((i + t * 1.5) * 1.1 + j * 0.7) > 0.25 ? hex("#79a85a") : hex("#4d86c0")); p.rect(465, 91, 3, 3, hex("#8a5b3c"));
  p.rect(437, 24, 26, 34, ink); p.rect(439, 26, 22, 30, hex("#f3e6b8")); for (let i = 0; i < 7; i++) p.rect(442 + (i % 2), 30 + i * 3, 16 - (i % 3) * 3, 1, hex(i ? "#8b7a4e" : "#5a2c66")); p.rect(455, 50, 4, 4, hex("#c23a32"));
  // Door, with a philosopher on it.
  p.rect(480, 22, 20, 122, trim); p.rect(484, 28, 16, 114, hex("#e4dfd4")); p.rect(487, 34, 13, 40, hex("#d6d0c4")); p.rect(487, 82, 13, 52, hex("#d6d0c4")); p.rect(490, 44, 5, 7, hex("#8d8a86")); p.rect(489, 49, 7, 4, hex("#a5a29c")); p.rect(496, 92, 3, 3, hex("#c9d6de"));

  // The rook charges by the shelf when it isn't out on the hill.
  drawRook(p, 262 + Math.round(Math.sin(t * 0.35) * 26), 172, t, { rolling: Math.abs(Math.cos(t * 0.35)) > 0.25, look: Math.cos(t * 0.35) > 0 ? 0.7 : -0.7 });
  // Clock on the sill, telling Providence time.
  p.rect(146, 94, 20, 8, ink); { let x = 147; for (const c of s.clock) { FONT[c]?.forEach((row, j) => [...row].forEach((q, i) => { if (q === "x") p.raw(x + i, 95 + j, [120, 240, 255]); })); x += c === ":" ? 2 : 4; } }
  const spot = SPOTS[s.hot];
  if (spot) { const [x, y, w, h] = spot, c: RGB = [255, 214, 110]; for (let i = -2; i <= w + 1; i++) if ((i + Math.floor(t * 8)) % 6 < 4) { p.raw(x + i, y - 2, c); p.raw(x + i, y + h + 1, c); } for (let j = -2; j <= h + 1; j++) if ((j + Math.floor(t * 8)) % 6 < 4) { p.raw(x - 2, y + j, c); p.raw(x + w + 1, y + j, c); } }
  return b;
}
