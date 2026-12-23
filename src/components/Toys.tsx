"use client";
/* Small pixel scenes for projects that have no recording: each acts out what
   the project does. 160 by 100. */
import { useRef } from "react";
import { usePixels } from "@/lib/usePixels";
type C = CanvasRenderingContext2D;
type Toy = { label: string; make: () => (c: C, t: number, dt: number) => void; fps?: number };
const box = (c: C, col: string, x: number, y: number, w: number, h: number) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
const bg = (c: C, col: string) => box(c, col, 0, 0, 160, 100);
const rnd = Math.random;

function go() {
  const N = 9; let b = new Int8Array(81), turn = 1, last = -1, moves = 0, wait = 0;
  const near = (i: number) => [i % N ? i - 1 : -1, i % N < 8 ? i + 1 : -1, i - N, i + N].filter((j) => j >= 0 && j < 81);
  const group = (g: Int8Array, i: number) => { const seen = new Set([i]), q = [i]; let lib = 0; for (const k of q) for (const j of near(k)) { if (!g[j]) lib++; else if (g[j] === g[i] && !seen.has(j)) { seen.add(j); q.push(j); } } return { q, lib }; };
  const play = () => {
    for (let n = 0; n < 90; n++) {
      const i = last >= 0 && rnd() < 0.55 ? near(last)[(rnd() * near(last).length) | 0] : (rnd() * 81) | 0;
      if (b[i] || near(i).every((j) => b[j] === turn)) continue;
      const g = b.slice(); g[i] = turn;
      for (const j of near(i)) if (g[j] === -turn) { const r = group(g, j); if (!r.lib) r.q.forEach((k) => (g[k] = 0)); }
      if (!group(g, i).lib) continue;
      b = g; last = i; turn = -turn; moves++; return;
    }
    moves = 99;
  };
  for (let i = 0; i < 16; i++) play();
  return (c: C, _t: number, dt: number) => {
    if ((wait += dt) > 0.6) { wait = 0; if (moves > 74) { b = new Int8Array(81); turn = 1; last = -1; moves = 0; } play(); }
    bg(c, "#26346e"); box(c, "#7d4f33", 33, 5, 96, 94); box(c, "#e3b56f", 33, 3, 96, 92);
    for (let i = 0; i < N; i++) { box(c, "#8a5f38", 40 + i * 10, 10, 1, 80); box(c, "#8a5f38", 40, 10 + i * 10, 81, 1); }
    b.forEach((v, i) => { if (!v) return; const x = 40 + (i % N) * 10, y = 10 + ((i / N) | 0) * 10; for (const [col, o] of [["#9c6d43", 1], [v > 0 ? "#23233a" : "#fbf7ec", 0]] as const) { box(c, col, x - 2, y - 4 + o, 5, 9); box(c, col, x - 4, y - 2 + o, 9, 5); box(c, col, x - 3, y - 3 + o, 7, 7); } box(c, v > 0 ? "#565b7d" : "#fff", x - 2, y - 2, 2, 2); if (i === last) box(c, "#e2574c", x, y, 2, 2); });
  };
}
function kernel() {
  const rows = Array.from({ length: 30 }, () => ({ w: 18 + rnd() * 62, ok: rnd() < 0.8 }));
  return (c: C, t: number) => {
    bg(c, "#2f7a4a"); for (let i = 0; i < 26; i++) box(c, "#3c8f59", (i * 37) % 156, (i * 23) % 98, 8, 1);
    box(c, "#1f5a35", 6, 10, 148, 82); for (let i = 0; i < 20; i++) { box(c, "#e2b23f", 12 + i * 5, 12, 3, 2); box(c, "#e2b23f", 12 + i * 5, 16, 3, 2); }
    box(c, "#c9ccd6", 134, 24, 22, 16); box(c, "#c9ccd6", 134, 44, 22, 16); box(c, "#c9ccd6", 138, 66, 18, 14); box(c, "#1b1e2e", 12, 24, 114, 60); box(c, "#0b0e1a", 15, 27, 108, 54);
    const n = Math.floor(t * 3) % 30, from = Math.max(0, n - 9);
    for (let i = from; i <= n; i++) { const y = 30 + (i - from) * 5, r = rows[i]; box(c, r.ok ? "#5fd07a" : "#ffb347", 18, y, 6, 2); box(c, "#9fb0d8", 27, y, i === n ? r.w * ((t * 3) % 1) : r.w, 2); }
    if (t % 0.6 < 0.3) box(c, "#dfe6ff", 18, 30 + (n - from + 1) * 5, 3, 3); box(c, Math.sin(t * 11) > 0 ? "#ff6b5e" : "#7a2b26", 128, 86, 3, 3); box(c, "#5fd07a", 134, 86, 3, 3);
  };
}
function hearts() {
  const p = Array.from({ length: 14 }, (_, i) => ({ x: i % 2 ? 126 + rnd() * 18 : 16 + rnd() * 18, y: 10 + ((i / 2) | 0) * 12.5, c: ["#ffb3c1", "#8fd3f4", "#ffe08a", "#b5e48c", "#cdb4ff"][(rnd() * 5) | 0] })), pair = [3, 9, 1, 13, 7, 5, 11];
  return (c: C, t: number) => {
    bg(c, "#5c1f3d"); for (let i = 0; i < 22; i++) box(c, "#742b4e", (i * 53) % 160, (i * 31 + t * 5) % 104, 3, 3);
    const k = (t * 0.8) % 9;
    pair.forEach((r, l) => { const a = p[l * 2], b = p[r], q = Math.min(1, Math.max(0, k - l)); if (!q) return; const x0 = a.x + 8, x1 = b.x, y0 = a.y + 4, y1 = b.y + 4; for (let i = 0; i < 40 * q; i++) if (i % 3) box(c, "#ff8fab", x0 + ((x1 - x0) * i) / 40, y0 + ((y1 - y0) * i) / 40, 2, 1); if (q > 0.5) { const x = (x0 + x1) / 2 - 3, y = (y0 + y1) / 2 - 3; for (const [i, j, w] of [[0, 0, 3], [4, 0, 3], [0, 1, 7], [1, 3, 5], [2, 4, 3], [3, 5, 1]]) box(c, "#ff4d6d", x + i, y + j, w, j === 1 ? 2 : 1); } });
    for (const q of p) { box(c, q.c, q.x, q.y, 8, 8); box(c, "#2b1020", q.x + 2, q.y + 3, 1, 2); box(c, "#2b1020", q.x + 5, q.y + 3, 1, 2); }
  };
}
function ladder() {
  const cards = Array.from({ length: 7 }, (_, i) => ({ r: 1300 + rnd() * 700, y: 8 + i * 13, c: ["#ff9f6b", "#6ec6ff", "#ffe08a", "#b5e48c", "#cdb4ff", "#ff8fab", "#8ff0d8"][i] })); let wait = 0, duel: [number, number] = [0, 1];
  return (c: C, t: number, dt: number) => {
    if ((wait += dt) > 1.3) { wait = 0; const o = [...cards.keys()].sort((a, b) => cards[b].r - cards[a].r), k = (rnd() * 6) | 0; duel = [o[k], o[k + 1]]; const A = cards[duel[0]], B = cards[duel[1]], e = 1 / (1 + 10 ** ((B.r - A.r) / 400)), s = rnd() < e ? 1 : 0; A.r += 110 * (s - e); B.r -= 110 * (s - e); }
    bg(c, "#141829"); const order = [...cards].sort((a, b) => b.r - a.r);
    order.forEach((q, i) => { q.y += (6 + i * 13 - q.y) * Math.min(1, dt * 6); });
    cards.forEach((q, i) => { const on = duel.includes(i); box(c, on ? "#33406e" : "#20263f", 8, q.y, 144, 11); box(c, "#f3efe6", 11, q.y + 2, 6, 7); box(c, "#9aa0b8", 12, q.y + 4, 4, 1); box(c, "#9aa0b8", 12, q.y + 6, 3, 1); box(c, q.c, 22, q.y + 3, Math.max(4, (q.r - 1000) / 9), 5); if (on && t % 0.4 < 0.2) box(c, "#ffe08a", 148, q.y + 4, 3, 3); });
  };
}
function archery() {
  let shot = 0, aim = 0, hits: [number, number][] = [];
  return (c: C, t: number, dt: number) => {
    shot += dt; if (shot > 2) { shot = 0; const h: [number, number] = [(rnd() - 0.5) * 22, (rnd() - 0.5) * 22]; hits = [...hits.slice(-4), h]; aim++; }
    bg(c, "#8fd0ee"); box(c, "#dff3fb", (t * 4) % 190 - 30, 14, 26, 5); box(c, "#dff3fb", (t * 4) % 190 - 24, 10, 14, 5); box(c, "#7fb552", 0, 74, 160, 26); box(c, "#99cc63", 0, 74, 160, 3);
    for (const [r, col] of [[19, "#f7f4ec"], [15, "#2b2c38"], [11, "#4fa3d8"], [7, "#e2574c"], [3, "#ffe08a"]] as const) for (let y = -r; y <= r; y++) { const w = Math.sqrt(r * r - y * y); box(c, col, 122 - w, 46 + y, w * 2, 1); }
    box(c, "#7a5033", 110, 62, 3, 26); box(c, "#7a5033", 131, 62, 3, 26);
    for (const [x, y] of hits.slice(0, shot < 0.45 ? -1 : undefined)) { box(c, "#7a5033", 122 + x - 10, 46 + y, 10, 1); box(c, "#e2574c", 122 + x - 12, 46 + y - 1, 3, 3); }
    if (shot < 0.45 && hits.length) { const [x, y] = hits[hits.length - 1], q = shot / 0.45; box(c, "#7a5033", 34 + (78 + x) * q, 52 + (y - 6) * q - Math.sin(q * 3.14) * 12, 10, 1); }
    box(c, "#33405e", 20, 52, 8, 18); box(c, "#f0bd9b", 21, 44, 7, 8); box(c, "#5a3c2a", 20, 42, 8, 3); box(c, "#2b2c38", 20, 70, 3, 10); box(c, "#2b2c38", 25, 70, 3, 10); box(c, "#7a5033", 34, 44, 2, 20); box(c, "#7a5033", 32, 42, 2, 3); box(c, "#7a5033", 32, 63, 2, 3); box(c, "#f0bd9b", 27, 54, 8, 2);
    for (let i = 0; i < 4; i++) box(c, i < (aim % 5) ? "#ffe08a" : "#ffffff66", 8 + i * 8, 6, 6, 6);
  };
}
function agents() {
  const w = Array.from({ length: 4 }, (_, i) => ({ seed: i * 9, lines: Array.from({ length: 24 }, () => 8 + rnd() * 34) }));
  return (c: C, t: number) => {
    bg(c, "#0f1324"); box(c, "#1c2340", 0, 0, 160, 8); for (let i = 0; i < 3; i++) box(c, ["#ff6b5e", "#ffc94d", "#5fd07a"][i], 4 + i * 6, 3, 3, 3);
    w.forEach((a, i) => { const x = 5 + (i % 2) * 77, y = 13 + ((i / 2) | 0) * 43, state = Math.floor(t / 2.6 + i * 1.7) % 4, col = ["#5fd07a", "#6ec6ff", "#ffc94d", "#5fd07a"][state]; box(c, col, x, y, 73, 38); box(c, "#161c34", x + 1, y + 1, 71, 36); box(c, col, x + 4, y + 4, 4, 4); box(c, "#7f8bb8", x + 11, y + 5, 26, 2);
      const n = Math.floor(t * (1.6 + i * 0.3) + a.seed); for (let k = 0; k < 6; k++) { const q = (n + k) % 24; box(c, ["#5b6899", "#8fa0d8", "#5b6899", "#49b8a4"][q % 4], x + 4 + (q % 3) * 4, y + 12 + k * 4, k === 5 ? a.lines[q] * ((t * 1.6) % 1) : a.lines[q], 2); } if (state === 2 && t % 0.5 < 0.25) box(c, "#ffc94d", x + 62, y + 4, 6, 4); });
  };
}
function sorter() {
  const jobs = Array.from({ length: 16 }, (_, i) => ({ p: i / 16, s: rnd(), c: ["#6ec6ff", "#ff9f6b", "#cdb4ff", "#8ff0d8"][i % 4] }));
  return (c: C, t: number, dt: number) => {
    bg(c, "#2a2140"); box(c, "#3a2f57", 0, 78, 160, 22);
    for (let i = 0; i < 6; i++) { box(c, "#4a3d6b", 6 + i * 25, 4, 18, 8); box(c, ["#6ec6ff", "#ff9f6b", "#cdb4ff", "#8ff0d8", "#ffe08a", "#ff8fab"][i], 9 + i * 25, 7, 12, 2); }
    box(c, "#c9ccd6", 58, 34, 44, 16); box(c, "#8d90a3", 58, 46, 44, 4); box(c, "#1b1e33", 64, 38, 22, 5); box(c, "#6ef5dc", 65 + ((t * 14) % 19), 39, 3, 3); box(c, "#ff6b5e", 92, 39, 4, 4);
    for (const j of jobs) { const o = j.p; j.p += dt * 0.14; if (j.p > 1) { j.p -= 1; j.s = rnd(); } const good = j.s > 0.55, lane = good ? 118 : 24; let x, y; if (o < 0.4) { const k = o / 0.4; x = 14 + j.s * 124 + (77 - 14 - j.s * 124) * k; y = 13 + 20 * k; } else { const k = (o - 0.4) / 0.6; x = 77 + (lane - 77) * Math.min(1, k * 1.6); y = 50 + 34 * Math.min(1, k * 1.3); } if (o > 0.36 && o < 0.42) continue; box(c, "#f3efe6", x, y, 9, 7); box(c, j.c, x + 1, y + 1, 4, 2); box(c, "#9aa0b8", x + 1, y + 4, 6, 1); if (good && o > 0.6) box(c, "#ffe08a", x + 6, y - 1, 3, 3); }
    box(c, "#ffe08a", 108, 95, 30, 2); box(c, "#7a6d9c", 14, 95, 30, 2);
  };
}
function moves() {
  return (c: C, t: number) => {
    bg(c, "#0f1a33"); const cx = 80 - t * 6;
    for (let gx = -1; gx < 14; gx++) for (let gy = 0; gy < 6; gy++) { const h = 8 + ((gx * 7 + gy * 13) & 15) * 1.6, x = ((gx * 17 + cx) % 221 + 221) % 221 - 30 + (gy % 2) * 8, y = 34 + gy * 12; box(c, "#26406e", x, y - h, 12, h); box(c, "#3b5f9c", x, y - h, 12, 2); box(c, "#1b2f55", x + 9, y - h, 3, h); }
  };
}
export const TOYS: Record<string, Toy> = {
  betago: { label: "A 9 by 9 Go board playing out a game", make: go }, finkos: { label: "A Raspberry Pi printing a kernel boot log", make: kernel, fps: 10 }, "cupid-on-thayer": { label: "Two columns of students being matched up", make: hearts },
  resumearena: { label: "Resumes trading places on a rating ladder", make: ladder, fps: 24 }, "campus-clash": { label: "An archer shooting at a target", make: archery, fps: 20 }, "ops-deck": { label: "Four coding agents at work in one window", make: agents }, "warm-path": { label: "Job postings being sorted by a machine", make: sorter, fps: 20 }, "*": { label: "A small pixel city", make: moves },
};
export default function Toy({ id }: { id: string }) {
  const toy = TOYS[id] ?? TOYS["*"], run = useRef<ReturnType<Toy["make"]> | null>(null);
  const ref = usePixels((c, t, dt) => (run.current ??= toy.make())(c, t, dt), { fps: toy.fps ?? 12 });
  return <canvas ref={ref} width={160} height={100} style={{ imageRendering: "pixelated" }} role="img" aria-label={toy.label} />;
}
