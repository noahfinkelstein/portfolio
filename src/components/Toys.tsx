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
const line = (c: C, col: string, x0: number, y0: number, x1: number, y1: number, w = 1) => { const n = Math.max(1, Math.hypot(x1 - x0, y1 - y0) | 0); for (let i = 0; i <= n; i++) box(c, col, x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, w, w); };
const ease = (k: number) => { const q = Math.min(1, Math.max(0, k)); return q * q * (3 - 2 * q); };
function order() {
  // Picture first, then question first. The bars show the scores we measured.
  const pic = (c: C, x: number, y: number) => { box(c, "#fff", x, y, 26, 20); box(c, "#8fd0ee", x + 2, y + 2, 22, 16); box(c, "#ffe08a", x + 17, y + 4, 4, 4); box(c, "#5f9f58", x + 2, y + 13, 22, 5); box(c, "#7a8fb5", x + 7, y + 8, 7, 5); box(c, "#7a8fb5", x + 9, y + 6, 3, 2); };
  const ask = (c: C, x: number, y: number) => { box(c, "#ffe9c2", x, y, 26, 20); box(c, "#a0733a", x + 4, y + 5, 18, 2); box(c, "#a0733a", x + 4, y + 9, 14, 2); box(c, "#a0733a", x + 4, y + 13, 9, 2); };
  return (c: C, t: number) => {
    bg(c, "#1d2350"); const T = t % 9, two = T > 4.5, k = two ? T - 4.5 : T, first = two ? ask : pic, second = two ? pic : ask;
    box(c, "#2a3270", 0, 46, 92, 5); for (let i = 0; i < 12; i++) box(c, "#3c468f", ((i * 9 + t * 14) % 100) - 6, 47, 4, 3);
    second(c, -30 + ease((k - 0.9) / 1.6) * 122, 26); first(c, -30 + ease(k / 1.6) * 122, 26);
    box(c, "#c9ccd6", 66, 18, 34, 36); box(c, "#9296ab", 66, 48, 34, 6); box(c, "#0f1430", 71, 24, 24, 14); const look = k < 2.4 ? -5 : 5; box(c, "#6ef5dc", 80 + look, 28, 6, 6); box(c, "#fff", 82 + look, 29, 2, 2); box(c, "#7a7f96", 80, 12, 2, 6); box(c, Math.sin(t * 9) > 0 ? "#ff6b5e" : "#7a2b26", 79, 9, 4, 4);
    [[58.3, "#5fd07a", pic, ask, 114], [46.7, "#ffb347", ask, pic, 138]].forEach(([v, col, , , x], i) => { const q = i ? (two ? ease((k - 2.4) / 1.2) : 0) : two ? 1 : ease((k - 2.4) / 1.2), h = (v as number) * q; box(c, "#2a3270", x as number, 16, 14, 68); box(c, col as string, x as number, 84 - h, 14, h); const w = i ? ["#ffe9c2", "#8fd0ee"] : ["#8fd0ee", "#ffe9c2"]; box(c, w[0], x as number, 88, 6, 5); box(c, w[1], (x as number) + 8, 88, 6, 5); });
    for (let i = 0; i < 5; i++) box(c, "#3c468f", 8 + i * 12, 70 + ((i * 7) % 4) * 4, 8, 2);
  };
}
function cutoff() {
  const pts = Array.from({ length: 150 }, () => { const b = rnd() < 0.42, g = () => rnd() + rnd() + rnd() - 1.5; return { x: (b ? 108 : 52) + g() * 27, y: 50 + g() * 26, b }; });
  return (c: C, t: number) => {
    bg(c, "#f2efe6"); for (let i = 0; i < 9; i++) { box(c, "#ddd8ca", 8 + i * 18, 6, 1, 82); box(c, "#ddd8ca", 6, 6 + i * 10, 148, 1); } box(c, "#4f5670", 6, 88, 148, 2); box(c, "#4f5670", 6, 6, 2, 84);
    const cut = 80 + Math.sin(t * 0.55) * 30; let miss = 0;
    for (const p of pts) { const over = p.x > cut, bad = over !== p.b; if (bad) miss++; box(c, over ? "#d6484a" : "#3f7fb8", p.x, p.y, 3, 3); if (bad) { box(c, "#1b1e33", p.x - 1, p.y - 1, 5, 1); box(c, "#1b1e33", p.x - 1, p.y + 3, 5, 1); } }
    for (let y = 6; y < 88; y += 5) box(c, "#1b1e33", cut, y, 2, 3); box(c, "#1b1e33", cut - 3, 90, 8, 5); box(c, "#1b1e33", 10, 95, 140, 3); box(c, "#ffb347", 10, 95, (140 * miss) / 60, 3);
  };
}
function membrane() {
  const rods = Array.from({ length: 58 }, () => ({ x: 52 + rnd() * 56, y: rnd() * 100, r: 2 + rnd() * 3 })), ps = Array.from({ length: 60 }, () => ({ x: rnd() * 46, y: rnd() * 100, tr: [] as [number, number][] }));
  return (c: C, _t: number, dt: number) => {
    bg(c, "#0f2a3a"); box(c, "#16394c", 48, 0, 64, 100); for (const r of rods) { box(c, "#3f7f8c", r.x - r.r, r.y - r.r + 1, r.r * 2, r.r * 2 - 2); box(c, "#3f7f8c", r.x - r.r + 1, r.y - r.r, r.r * 2 - 2, r.r * 2); box(c, "#66aeb8", r.x - r.r + 1, r.y - r.r + 1, 2, 2); }
    for (const p of ps) {
      for (let s = 0; s < 3; s++) { const v = Math.sqrt(dt) * 9, x = p.x + (rnd() - 0.485) * v, y = p.y + (rnd() - 0.5) * v; if (x > 1 && y > 1 && y < 98 && !rods.some((r) => Math.abs(r.x - x) < r.r + 1 && Math.abs(r.y - y) < r.r + 1)) { p.x = x; p.y = y; } }
      if (p.x > 157) { p.x = 2; p.y = rnd() * 100; p.tr = []; } p.tr = [...p.tr.slice(-7), [p.x, p.y]]; p.tr.forEach(([x, y], i) => box(c, i > 5 ? "#ffcf5c" : "#8a7a45", x, y, 1, 1)); box(c, "#ffcf5c", p.x - 1, p.y - 1, 3, 3);
    }
  };
}
function rooms() {
  const at = (i: number) => [14 + (i % 4) * 35, 8 + ((i / 4) | 0) * 24] as const, doors = [[0, 1], [1, 2], [2, 6], [6, 5], [5, 9], [9, 10], [10, 11], [2, 3], [4, 5], [8, 9]], path = [0, 1, 2, 6, 5, 9, 10, 11];
  return (c: C, t: number) => {
    bg(c, "#14201a"); const k = (t * 0.9) % 10, s = Math.min(6, Math.floor(k)), f = k >= 7 ? 1 : ease((k - s) * 1.5);
    for (const [a, b] of doors) { const [x, y] = at(a), [u, v] = at(b); line(c, "#355a43", x + 13, y + 8, u + 13, v + 8, 3); }
    for (let i = 0; i < 12; i++) { const [x, y] = at(i), seen = path.indexOf(i) >= 0 && path.indexOf(i) <= s + (f > 0.6 ? 1 : 0); box(c, seen ? "#5fd07a" : "#355a43", x, y, 27, 17); box(c, seen ? "#1f3b2b" : "#192a20", x + 1, y + 1, 25, 15); }
    const [gx, gy] = at(11); if (k < 7) { box(c, "#ffcf5c", gx + 16, gy + 6, 6, 4); box(c, "#ffcf5c", gx + 18, gy + 10, 2, 3); }
    const [x, y] = at(path[s]), [u, v] = at(path[s + 1]), X = x + (u - x) * f + 9, Y = y + (v - y) * f + 4; box(c, "#f3efe6", X, Y, 8, 7); box(c, "#1b1e33", X + 2, Y + 2, 1, 2); box(c, "#1b1e33", X + 5, Y + 2, 1, 2); box(c, "#c9ccd6", X + 1, Y + 7, 2, 2); box(c, "#c9ccd6", X + 5, Y + 7, 2, 2);
    if (k >= 7) for (let i = 0; i < 14; i++) box(c, ["#ffcf5c", "#ff6b5e", "#6ec6ff"][i % 3], gx + 13 + Math.sin(i * 2.4) * (k - 7) * 16, gy + 6 + Math.cos(i * 2.4) * (k - 7) * 12, 2, 2);
    box(c, "#0b120e", 6, 82, 148, 14); box(c, "#5fd07a", 10, 87, 3, 3); box(c, "#9fe0b0", 17, 87, 10 + ((path[s] * 17) % 40) * Math.min(1, (k % 1) * 2), 3); if (t % 0.6 < 0.3) box(c, "#9fe0b0", 72, 86, 3, 5);
  };
}
function backprop() {
  const L = [4, 6, 6, 3], at = (l: number, i: number) => [18 + l * 32, 44 + (i - (L[l] - 1) / 2) * 12] as const; let loss = 1, hist: number[] = [];
  return (c: C, t: number) => {
    bg(c, "#231a38"); const T = (t * 0.8) % 2, back = T > 1, p = (back ? 2 - T : T) * 3.4, n = Math.floor(t * 0.8 / 2) % 26; loss = Math.exp(-n / 8) * 0.9 + 0.08; if (hist.length !== n + 1) hist = Array.from({ length: n + 1 }, (_, i) => Math.exp(-i / 8) * 0.9 + 0.08 + Math.sin(i * 4) * 0.03);
    for (let l = 0; l < 3; l++) for (let i = 0; i < L[l]; i++) for (let j = 0; j < L[l + 1]; j++) { const [x, y] = at(l, i), [u, v] = at(l + 1, j); line(c, "#3d2f5e", x, y, u, v); const q = p - l; if (q > 0 && q < 1 && (i + j + n) % 2) box(c, back ? "#ff9f6b" : "#6ec6ff", x + (u - x) * q - 1, y + (v - y) * q - 1, 2, 2); }
    L.forEach((m, l) => { for (let i = 0; i < m; i++) { const [x, y] = at(l, i), hot = Math.abs(p - l) < 0.4; box(c, hot ? (back ? "#ff9f6b" : "#6ec6ff") : "#8573b5", x - 3, y - 3, 7, 7); box(c, "#fff", x - 1, y - 1, 2, 2); } });
    box(c, "#3d2f5e", 130, 16, 24, 56); hist.forEach((h, i) => box(c, "#5fd07a", 131 + i * 0.85, 70 - h * 50, 2, 2)); box(c, "#3d2f5e", 10, 86, 144, 5); box(c, "#ff8fab", 10, 86, 144 * loss, 5);
  };
}
function othello() {
  // A real game, played by looking one move ahead at a table of square values.
  const V = [120, -20, 20, 5, 5, 20, -20, 120, -20, -40, -5, -5, -5, -5, -40, -20, 20, -5, 15, 3, 3, 15, -5, 20, 5, -5, 3, 3, 3, 3, -5, 5], val = (i: number) => V[(i >> 3 < 4 ? i >> 3 : 7 - (i >> 3)) * 8 + (i & 7)];
  let g = new Int8Array(64), turn = 1, wait = 0, flips = new Map<number, number>(), last = -1;
  const reset = () => { g = new Int8Array(64); g[27] = g[36] = -1; g[28] = g[35] = 1; turn = 1; last = -1; }; reset();
  const taken = (i: number, c: number) => { const out: number[] = []; if (g[i]) return out; for (let dx = -1; dx < 2; dx++) for (let dy = -1; dy < 2; dy++) { if (!dx && !dy) continue; const run: number[] = []; let x = (i & 7) + dx, y = (i >> 3) + dy; while (x >= 0 && y >= 0 && x < 8 && y < 8 && g[y * 8 + x] === -c) { run.push(y * 8 + x); x += dx; y += dy; } if (run.length && x >= 0 && y >= 0 && x < 8 && y < 8 && g[y * 8 + x] === c) out.push(...run); } return out; };
  const step = () => { for (let pass = 0; pass < 2; pass++) { let best = -1e9, at = -1, run: number[] = []; for (let i = 0; i < 64; i++) { const t = taken(i, turn); if (!t.length) continue; const v = val(i) + t.length * 2 + rnd() * 14; if (v > best) { best = v; at = i; run = t; } } if (at >= 0) { g[at] = turn; last = at; for (const j of run) { flips.set(j, 0); g[j] = turn; } turn = -turn; return true; } turn = -turn; } return false; };
  for (let i = 0; i < 14; i++) step(); flips.clear();
  return (c: C, _t: number, dt: number) => {
    if ((wait += dt) > 0.95) { wait = 0; if (!step()) { wait = -2.5; reset(); } }
    bg(c, "#3b2a22"); box(c, "#24180f", 31, 3, 98, 96); box(c, "#2f8a56", 32, 2, 96, 96); for (let i = 1; i < 8; i++) { box(c, "#1f6a40", 32 + i * 12, 2, 1, 96); box(c, "#1f6a40", 32, 2 + i * 12, 96, 1); }
    g.forEach((v, i) => { if (!v) return; const x = 38 + (i & 7) * 12, y = 8 + (i >> 3) * 12; let w = 9, col = v; const f = flips.get(i); if (f !== undefined) { const k = f + dt * 2.6; if (k >= 1) flips.delete(i); else { flips.set(i, k); w = Math.max(1, Math.round(9 * Math.abs(1 - 2 * k))); if (k < 0.5) col = -v; } } const h = (w - 1) / 2; box(c, "#1b5a37", x - h + 1, y - 3, w, 9); box(c, col > 0 ? "#1d1d2a" : "#f7f3e8", x - h, y - 4, w, 8); if (w > 6) { box(c, col > 0 ? "#1d1d2a" : "#f7f3e8", x - h - 1 + 1, y - 3, w, 6); box(c, col > 0 ? "#4b4d66" : "#ffffff", x - 2, y - 3, 3, 1); } if (i === last) box(c, "#e2574c", x, y, 2, 2); });
    let b = 0, w = 0; g.forEach((v) => { if (v > 0) b++; else if (v) w++; }); box(c, "#24180f", 10, 6, 10, 88); const k = (88 * b) / Math.max(1, b + w); box(c, "#1d1d2a", 11, 7, 8, k - 2); box(c, "#f7f3e8", 11, 6 + k, 8, 87 - k);
  };
}
export const TOYS: Record<string, Toy> = {
  betago: { label: "A 9 by 9 Go board playing out a game", make: go }, finkos: { label: "A Raspberry Pi printing a kernel boot log", make: kernel, fps: 10 }, "cupid-on-thayer": { label: "Two columns of students being matched up", make: hearts },
  resumearena: { label: "Resumes trading places on a rating ladder", make: ladder, fps: 24 }, "campus-clash": { label: "An archer shooting at a target", make: archery, fps: 20 }, "ops-deck": { label: "Four coding agents at work in one window", make: agents }, "warm-path": { label: "Job postings being sorted by a machine", make: sorter, fps: 20 }, "modality-order": { label: "A robot shown a picture then a question, and the reverse, with its two scores", make: order, fps: 20 }, "long-covid-index": { label: "Two groups of made-up points and a cutoff sliding between them", make: cutoff }, membranes: { label: "Particles jostling through a dense membrane", make: membrane, fps: 20 }, textworld: { label: "A small agent finding its way through connected rooms", make: rooms, fps: 20 }, beras: { label: "Signals running forward through a network and gradients running back", make: backprop, fps: 20 }, othello: { label: "An Othello board playing itself", make: othello, fps: 20 }, "*": { label: "A small pixel city", make: moves },
};
export default function Toy({ id }: { id: string }) {
  const toy = TOYS[id] ?? TOYS["*"], run = useRef<ReturnType<Toy["make"]> | null>(null);
  const ref = usePixels((c, t, dt) => (run.current ??= toy.make())(c, t, dt), { fps: toy.fps ?? 12 });
  return <canvas ref={ref} width={160} height={100} style={{ imageRendering: "pixelated" }} role="img" aria-label={toy.label} />;
}
