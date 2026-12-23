"use client";
/* Behind the page: sky, weather and things that float, and a rail line down the
   right-hand side. The train runs from Providence, at the top, to Boston at the foot. */
import { time, useClock } from "@/lib/clock";
import { usePixels } from "@/lib/usePixels";
import { rng, seasonOf } from "@/scene/render";
import { monthInProvidence } from "@/scene/sky";
type C = CanvasRenderingContext2D;
const box = (c: C, f: string, x: number, y: number, w: number, h: number) => { c.fillStyle = f; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
const KNIGHT = ["....x.x...", "...xxxxx..", "..xxxxxxx.", ".xxoxxxxx.", "xxxxxxxxx.", "xx..xxxxx.", "...xxxxxx.", "..xxxxxx..", "..xxxxxx..", ".xxxxxxxx.", ".xxxxxxxx."];
const sprite = (c: C, rows: string[], x: number, y: number, a: string, b: string) => rows.forEach((r, j) => [...r].forEach((q, i) => { if (q !== ".") box(c, q === "o" ? b : a, x + i, y + j, 1, 1); }));
function balloon(c: C, x: number, y: number, r: number, a: string, b: string, knight: boolean) {
  for (let j = -r; j <= r + 4; j++) { const w = Math.round(j < 2 ? Math.sqrt(Math.max(0, r * r - j * j)) : r * (1 - (j - 1) / (r + 7))); for (let k = 0; k < 6; k++) box(c, k & 1 ? b : a, x - w + (k * 2 * w) / 6, y + j, (2 * w) / 6 + 1, 1); box(c, "rgb(20 20 50 / 0.16)", x + w * 0.45, y + j, w * 0.55 + 1, 1); }
  if (knight) { box(c, a, x - 7, y - 7, 14, 14); sprite(c, KNIGHT, x - 5, y - 6, b, a); }
  box(c, "#6b4a34", x - 3, y + r + 5, 1, 4); box(c, "#6b4a34", x + 2, y + r + 5, 1, 4); box(c, "#96683f", x - 4, y + r + 9, 7, 4); box(c, "#6b4a34", x - 4, y + r + 9, 7, 1);
}
function cloud(c: C, x: number, y: number, s: number, f: string, g: string) { box(c, g, x, y + 5 * s, 34 * s, 3 * s); box(c, f, x, y + 3 * s, 34 * s, 3 * s); box(c, f, x + 5 * s, y, 13 * s, 4 * s); box(c, f, x + 15 * s, y - 3 * s, 11 * s, 7 * s); }
const FLOAT = Array.from({ length: 16 }, (_, i) => { const r = rng(i * 31 + 3); return { side: i % 2, u: r(), y: 60 + i * 175 + r() * 60, r: 10 + Math.floor(r() * 6), k: i % 4 }; });
const HUES = [["#a3262a", "#f4ead6"], ["#2f5d8a", "#f4ead6"], ["#e0a92e", "#a3262a"], ["#35633f", "#f2d58a"]];

export default function Backdrop() {
  useClock();
  const ref = usePixels((c, t, _dt, cv) => {
    const k = innerWidth < 720 ? 2 : 3, W = Math.ceil(innerWidth / k), H = Math.ceil(innerHeight / k); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    const doc = document.documentElement.scrollHeight - innerHeight, p = Math.min(1, scrollY / Math.max(1, doc)), s = scrollY / k, dark = document.documentElement.dataset.theme === "dark", season = seasonOf(monthInProvidence(time())), gut = Math.max(0, (W - Math.min(W, 1184 / k)) / 2 + (W * k > 1184 ? 14 : 4));
    // Sky, warming towards the bottom of the page.
    const top = dark ? [16, 22, 58] : [205, 228, 241], end = dark ? [44, 30, 82] : [253, 228, 204], low = dark ? [30, 42, 98] : [236, 244, 248], lowEnd = dark ? [92, 48, 96] : [255, 242, 226];
    for (let i = 0; i < 12; i++) { const q = i / 11, col = [0, 1, 2].map((n) => { const a = top[n] + (end[n] - top[n]) * p, b = low[n] + (lowEnd[n] - low[n]) * p; return Math.round(a + (b - a) * q); }); box(c, `rgb(${col})`, 0, (H * i) / 12, W, H / 12 + 1); }
    if (dark) {
      const r = rng(4); for (let i = 0; i < 170; i++) { const x = r() * W, y = (((r() * H * 1.6 - s * 0.12) % (H * 1.1)) + H * 1.1) % (H * 1.1), big = r() < 0.12; box(c, Math.sin(t * 1.5 + i) > 0.3 ? "#eef1ff" : "#8492d6", x, y, 1, 1); if (big) { box(c, "#6a78bf", x - 1, y, 3, 1); box(c, "#6a78bf", x, y - 1, 1, 3); box(c, "#ffffff", x, y, 1, 1); } }
      // The Milky Way.
      const m = rng(9); for (let i = 0; i < 520; i++) { const u = m() * 1.4 - 0.2, off = (m() + m() + m() - 1.5) * 34, x = u * W, y = H * 0.9 - u * H * 0.8 + off - ((s * 0.05) % 40); box(c, m() < 0.25 ? "#8f86d8" : "#3d4a94", x, y, m() < 0.2 ? 2 : 1, 1); }
    }
    for (let i = 0; i < 7; i++) { const x = ((i * 137 + t * (1 + (i % 3) * 0.6)) % (W + 120)) - 80, y = ((((i * 83 - s * (0.16 + (i % 3) * 0.05)) % (H + 60)) + H + 60) % (H + 60)) - 30; cloud(c, x, y, i % 3 === 0 ? 2 : 1, dark ? "#25306e" : "#ffffff", dark ? "#1c255a" : "#cfdfea"); }
    // Balloons by day; by night they're lit from inside, with planets between them.
    for (const [i, f] of FLOAT.entries()) {
      const y = f.y - s * 0.42 + Math.sin(t * 0.5 + i) * 3; if (y < -50 || y > H + 40) continue; const x = f.side ? W - gut * (0.15 + f.u * 0.45) : gut * (0.2 + f.u * 0.6), [a, b] = HUES[f.k];
      if (dark && f.k === 2) { const R = f.r - 3; for (let j = -R; j <= R; j++) { const w = Math.sqrt(R * R - j * j); box(c, j % 4 === 0 ? "#c98a5a" : "#e6b07a", x - w, y + j, w * 2, 1); box(c, "rgb(16 20 56 / 0.35)", x + w * 0.2, y + j, w * 0.8, 1); } box(c, "#f3ddb8", x - R - 6, y + 1, R * 2 + 12, 1); box(c, "#bfa988", x - R - 4, y + 2, R * 2 + 8, 1); continue; }
      if (dark) { c.globalAlpha = 0.09 + 0.03 * Math.sin(t * 5 + i); for (const G of [f.r + 9, f.r + 5]) for (let j = -G; j <= G; j++) { const w = Math.sqrt(G * G - j * j); box(c, "#ffcf7a", x - w, y + j, w * 2, 1); } c.globalAlpha = 1; }
      balloon(c, x, y, f.r, a, b, i % 3 === 0 && f.r > 11);
    }
    // The line to Boston.
    if (gut > 22) {
      const x = W - gut * 0.42, snow = season === "winter", leaf = snow ? ["#dfe9f1", "#8fa3a0"] : season === "autumn" ? ["#c9622f", "#8a3f22"] : ["#5d9a4c", "#3f7438"], off = ((s % 6) + 6) % 6;
      box(c, dark ? "#2a3364" : snow ? "#e9f0f5" : "#cdbf9e", x - 6, 0, 13, H); for (let y = -off; y < H; y += 6) box(c, dark ? "#6b5a5a" : "#8a6a4c", x - 5, y, 11, 2); box(c, dark ? "#aab4e0" : "#5b6274", x - 3, 0, 1, H); box(c, dark ? "#aab4e0" : "#5b6274", x + 3, 0, 1, H);
      const first = Math.floor(s / 38) - 1; for (let i = first; i < first + H / 38 + 3; i++) { const r = rng(i * 13 + 7), y = i * 38 - s, l = r() < 0.5, tx = l ? x - 15 - r() * 4 : x + 13; if (tx < 2 || tx > W + 3) continue; box(c, "rgb(20 24 60 / 0.16)", tx - 3, y + 7, 9, 2); box(c, "#6b4a34", tx, y + 3, 2, 5); for (let j = 0; j < 4; j++) box(c, dark ? (j & 1 ? "#2c4a52" : "#3d6262") : leaf[j & 1], tx - j, y - 5 + j * 2.4, 2 + j * 2, 3); if (snow) box(c, "#ffffff", tx, y - 5, 2, 1); }
      const ty = 18 + p * (H - 88);
      for (let q = 0; q < 3; q++) { const y = ty + (2 - q) * 21; box(c, "rgb(10 14 40 / 0.3)", x - 4, y + 2, 11, 19); box(c, "#d5d9e2", x - 5, y, 11, 19); box(c, "#7a2f86", x - 5, y, 1, 19); box(c, "#7a2f86", x + 5, y, 1, 19); box(c, "#aab0bf", x - 2, y + 3, 5, 4); box(c, "#aab0bf", x - 2, y + 11, 5, 4); if (q === 0) { box(c, "#33405e", x - 3, y + 15, 7, 3); box(c, "#fff4be", x - 4, y + 18, 2, 1); box(c, "#fff4be", x + 3, y + 18, 2, 1); if (dark) { c.globalAlpha = 0.22; for (let j = 0; j < 20; j++) box(c, "#fff4be", x - 4 - j * 0.35, y + 19 + j, 9 + j * 0.7, 1); c.globalAlpha = 1; } } }
    }
    if (season === "winter") for (let i = 0; i < 70; i++) { const a = (i * 97.13) % 1000, z = 6 + (i % 5) * 3; box(c, dark ? "#c9d3f7" : "#ffffff", (((a * 5.7 + Math.sin(t * 0.7 + a) * 8) % W) + W) % W, (((a * 3.1 + t * z - s * 0.3) % H) + H) % H, i % 6 ? 1 : 2, i % 6 ? 1 : 2); }
  }, { fps: 24 });
  return <canvas ref={ref} aria-hidden="true" data-print-hide style={{ position: "fixed", inset: 0, width: "100%", height: "100%", zIndex: -1, imageRendering: "pixelated", pointerEvents: "none" }} />;
}
