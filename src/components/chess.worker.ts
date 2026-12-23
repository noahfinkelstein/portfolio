/* The chess engine behind the board. A small engine of its own: 0x88 board, alpha-beta with a
   table of positions already seen, captures searched until things are quiet,
   deepening until its time is up. chess.js keeps the rules on the page. */
const [P, N, B, R, Q, K] = [1, 2, 3, 4, 5, 6], VAL = [0, 100, 320, 335, 500, 950, 0];
const DIRS: Record<number, number[]> = { [N]: [31, 33, 14, 18, -31, -33, -14, -18], [B]: [15, 17, -15, -17], [R]: [1, -1, 16, -16], [Q]: [1, -1, 16, -16, 15, 17, -15, -17], [K]: [1, -1, 16, -16, 15, 17, -15, -17] };
// Where each piece likes to stand, from White's side, a8 first.
const T: Record<number, number[]> = {
  [P]: [0,0,0,0,0,0,0,0,60,60,60,60,60,60,60,60,14,14,24,36,36,24,14,14,6,6,14,30,30,14,6,6,0,0,8,26,26,4,0,0,5,-4,-6,4,4,-10,-4,5,5,10,10,-24,-24,12,10,5,0,0,0,0,0,0,0,0],
  [N]: [-50,-35,-30,-30,-30,-30,-35,-50,-35,-20,0,2,2,0,-20,-35,-30,4,14,18,18,14,4,-30,-30,6,18,24,24,18,6,-30,-30,2,16,22,22,16,2,-30,-30,6,14,12,12,14,6,-30,-35,-20,0,6,6,0,-20,-35,-50,-32,-30,-28,-28,-30,-32,-50],
  [B]: [-20,-10,-10,-10,-10,-10,-10,-20,-10,0,0,0,0,0,0,-10,-10,0,6,10,10,6,0,-10,-10,6,6,12,12,6,6,-10,-10,2,14,12,12,14,2,-10,-10,10,10,8,8,10,10,-10,-10,12,2,4,4,2,12,-10,-20,-10,-14,-10,-10,-14,-10,-20],
  [R]: [4,4,4,4,4,4,4,4,14,18,18,18,18,18,18,14,-2,0,0,0,0,0,0,-2,-2,0,0,0,0,0,0,-2,-2,0,0,0,0,0,0,-2,-2,0,0,0,0,0,0,-2,-4,0,0,2,2,0,0,-4,-2,0,4,10,10,6,0,-2],
  [Q]: [-20,-10,-8,-4,-4,-8,-10,-20,-10,0,0,0,0,0,0,-10,-8,0,6,6,6,6,0,-8,-4,0,6,8,8,6,0,-4,-4,0,6,8,8,6,0,-4,-8,4,5,5,5,5,0,-8,-10,0,4,2,2,0,0,-10,-20,-10,-8,2,-4,-10,-12,-20],
  [K]: [-40,-50,-50,-60,-60,-50,-50,-40,-40,-50,-50,-60,-60,-50,-50,-40,-40,-50,-50,-60,-60,-50,-50,-40,-40,-50,-50,-60,-60,-50,-50,-40,-30,-40,-40,-50,-50,-40,-40,-30,-16,-24,-30,-34,-34,-30,-24,-16,10,10,-8,-16,-16,-10,10,10,16,34,14,-6,0,-4,38,18],
};
const END = Array.from({ length: 64 }, (_, i) => 26 - 9 * (Math.abs((i % 8) - 3.5) + Math.abs((i >> 3) - 3.5)));
const Z = (() => { let s = 0x9e3779b9; const r = () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return s | 0; }; return { p: Array.from({ length: 13 * 128 }, () => [r(), r()] as const), t: [r(), r()], c: Array.from({ length: 16 }, () => [r(), r()] as const), e: Array.from({ length: 128 }, () => [r(), r()] as const) }; })();

const bd = new Int8Array(128); let side = 1, castle = 0, ep = -1, kings = [0, 0], h1 = 0, h2 = 0, stop = 0, nodes = 0;
const at = (p: number, s: number) => Z.p[(p + 6) * 128 + s];
const flip = (p: number, s: number) => { const z = at(p, s); h1 ^= z[0]; h2 ^= z[1]; };
const sq = (s: string) => (8 - Number(s[1])) * 16 + s.charCodeAt(0) - 97, name = (s: number) => "abcdefgh"[s & 7] + (8 - (s >> 4));
function load(fen: string) {
  bd.fill(0); h1 = h2 = 0; const [b, t, c, e] = fen.split(" "); let y = 0, x = 0;
  for (const ch of b) { if (ch === "/") { y++; x = 0; } else if (ch < "9") x += Number(ch); else { const k = "pnbrqk".indexOf(ch.toLowerCase()) + 1, v = ch < "a" ? k : -k, s = y * 16 + x++; bd[s] = v; flip(v, s); if (k === K) kings[v > 0 ? 1 : 0] = s; } }
  side = t === "w" ? 1 : -1; if (side < 0) { h1 ^= Z.t[0]; h2 ^= Z.t[1]; }
  castle = (c.includes("K") ? 1 : 0) | (c.includes("Q") ? 2 : 0) | (c.includes("k") ? 4 : 0) | (c.includes("q") ? 8 : 0); ep = e === "-" ? -1 : sq(e);
}
function hit(s: number, by: number): boolean {
  for (const d of DIRS[N]) { const t = s + d; if (!(t & 0x88) && bd[t] === by * N) return true; }
  for (const d of DIRS[K]) { let t = s + d; if (!(t & 0x88) && bd[t] === by * K) return true; const line = d === 1 || d === -1 || d === 16 || d === -16; while (!(t & 0x88)) { const p = bd[t] * by; if (p) { if (p === Q || p === (line ? R : B)) return true; break; } if (bd[t]) break; t += d; } }
  for (const d of [15, 17]) { const t = s + by * d; if (!(t & 0x88) && bd[t] === by * P) return true; }
  return false;
}
// A move packs from, to, and a flag: 1 double push, 2 en passant, 3 castle, 4 promotion.
const pack = (f: number, t: number, k = 0) => f | (t << 7) | (k << 14);
function gen(quiet: boolean): number[] {
  const out: number[] = [];
  for (let s = 0; s < 120; s++) {
    if (s & 0x88) { s += 7; continue; } const v = bd[s] * side; if (v <= 0) continue;
    if (v === P) {
      const f = -16 * side, one = s + f, last = side > 0 ? 0 : 7, home = side > 0 ? 6 : 1;
      if (!bd[one]) { if (one >> 4 === last) out.push(pack(s, one, 4)); else if (quiet) { out.push(pack(s, one)); if (s >> 4 === home && !bd[one + f]) out.push(pack(s, one + f, 1)); } }
      for (const d of [f - 1, f + 1]) { const t = s + d; if (t & 0x88) continue; if (bd[t] * side < 0) out.push(pack(s, t, t >> 4 === last ? 4 : 0)); else if (t === ep) out.push(pack(s, t, 2)); }
      continue;
    }
    for (const d of DIRS[v]) { let t = s + d; while (!(t & 0x88)) { const q = bd[t] * side; if (q > 0) break; if (q < 0) { out.push(pack(s, t)); break; } if (quiet) out.push(pack(s, t)); if (v === N || v === K) break; t += d; } }
    if (v === K && quiet && !hit(s, -side)) { const c = side > 0 ? castle : castle >> 2; if (c & 1 && !bd[s + 1] && !bd[s + 2] && !hit(s + 1, -side)) out.push(pack(s, s + 2, 3)); if (c & 2 && !bd[s - 1] && !bd[s - 2] && !bd[s - 3] && !hit(s - 1, -side)) out.push(pack(s, s - 2, 3)); }
  }
  return out;
}
const RIGHTS: Record<number, number> = { [sq("a1")]: 13, [sq("h1")]: 14, [sq("e1")]: 12, [sq("a8")]: 7, [sq("h8")]: 11, [sq("e8")]: 3 };
type Undo = [cap: number, castle: number, ep: number, h1: number, h2: number];
function make(m: number): Undo | null {
  const f = m & 127, t = (m >> 7) & 127, k = m >> 14, p = bd[f], cs = k === 2 ? t + 16 * side : t, cap = bd[cs], u: Undo = [cap, castle, ep, h1, h2];
  if (cap) { bd[cs] = 0; flip(cap, cs); }
  bd[f] = 0; flip(p, f); const q = k === 4 ? Q * side : p; bd[t] = q; flip(q, t); if (p === K * side) kings[side > 0 ? 1 : 0] = t;
  if (k === 3) { const a = t > f ? t + 1 : t - 2, b = t > f ? t - 1 : t + 1; bd[b] = bd[a]; bd[a] = 0; flip(bd[b], a); flip(bd[b], b); }
  castle &= (RIGHTS[f] ?? 15) & (RIGHTS[t] ?? 15); ep = k === 1 ? (f + t) >> 1 : -1; side = -side; h1 ^= Z.t[0]; h2 ^= Z.t[1];
  if (hit(kings[side > 0 ? 0 : 1], side)) { undo(m, u); return null; }
  return u;
}
function undo(m: number, u: Undo) {
  side = -side; const f = m & 127, t = (m >> 7) & 127, k = m >> 14, p = k === 4 ? P * side : bd[t];
  bd[t] = 0; bd[f] = p; if (u[0]) bd[k === 2 ? t + 16 * side : t] = u[0]; if (p === K * side) kings[side > 0 ? 1 : 0] = f;
  if (k === 3) { const a = t > f ? t + 1 : t - 2, b = t > f ? t - 1 : t + 1; bd[a] = bd[b]; bd[b] = 0; }
  [, castle, ep, h1, h2] = u;
}
function score(): number {
  let s = 0, big = 0, kw = 0, kb = 0; const wp = new Int8Array(8), bp = new Int8Array(8), bishops = [0, 0];
  for (let i = 0; i < 120; i++) { if (i & 0x88) { i += 7; continue; } const v = bd[i]; if (!v) continue; const a = v < 0 ? -v : v, w = v > 0, x = i & 7, y = i >> 4, j = (w ? y : 7 - y) * 8 + x; if (a === K) { if (w) kw = j; else kb = j; continue; } if (a === P) (w ? wp : bp)[x]++; else big += VAL[a]; if (a === B) bishops[w ? 1 : 0]++; s += (w ? 1 : -1) * (VAL[a] + T[a][j]); }
  for (let x = 0; x < 8; x++) { if (wp[x] > 1) s -= 14; if (bp[x] > 1) s += 14; if (wp[x] && !wp[x - 1] && !wp[x + 1]) s -= 11; if (bp[x] && !bp[x - 1] && !bp[x + 1]) s += 11; }
  s += (bishops[1] > 1 ? 28 : 0) - (bishops[0] > 1 ? 28 : 0); const k = Math.min(1, big / 4600); s += (T[K][kw] - T[K][kb]) * k + (END[kw] - END[kb]) * (1 - k);
  return s * side;
}
const rank = (m: number, first: number) => { if (m === first) return 1e6; const c = Math.abs(bd[(m >> 7) & 127]); return (c ? 10 * VAL[c] - VAL[Math.abs(bd[m & 127])] + 1000 : 0) + (m >> 14 === 4 ? 900 : 0); };
const sorted = (ms: number[], first = 0) => { const w = new Map(ms.map((m) => [m, rank(m, first)])); return ms.sort((a, b) => w.get(b)! - w.get(a)!); };
const late = () => { if ((++nodes & 1023) === 0 && performance.now() > stop) throw "late"; };
type Seen = { h: number; d: number; v: number; k: number; m: number };
let table = new Map<number, Seen>();
function calm(a: number, b: number): number {
  late(); const s = score(); if (s >= b) return s; if (s > a) a = s;
  for (const m of sorted(gen(false))) { const u = make(m); if (!u) continue; const v = -calm(-b, -a); undo(m, u); if (v >= b) return v; if (v > a) a = v; }
  return a;
}
function search(d: number, a: number, b: number, ply: number): number {
  late(); const check = hit(kings[side > 0 ? 1 : 0], -side); if (check) d++; if (d <= 0) return calm(a, b);
  const old = table.get(h1), t = old?.h === h2 ? old : undefined, a0 = a;
  if (t && t.d >= d && Math.abs(t.v) < 9e4 && (t.k === 0 || (t.k > 0 ? t.v >= b : t.v <= a))) return t.v;
  let best = -1e6, move = 0, n = 0;
  for (const m of sorted(gen(true), t?.m)) { const u = make(m); if (!u) continue; n++; let v; if (n > 4 && d > 2 && !check && !u[0]) { v = -search(d - 2, -a - 1, -a, ply + 1); if (v > a) v = -search(d - 1, -b, -a, ply + 1); } else v = -search(d - 1, -b, -a, ply + 1); undo(m, u); if (v > best) { best = v; move = m; } if (v > a) a = v; if (a >= b) break; }
  if (!n) return check ? -1e5 + ply : 0;
  if (table.size < 400000) table.set(h1, { h: h2, d, v: best, k: best <= a0 ? -1 : best >= b ? 1 : 0, m: move });
  return best;
}
// First replies, so games don't all open the same way.
const BOOK: Record<string, string[]> = { "": ["e2e4"], e4: ["e7e5", "c7c5", "e7e6", "c7c6"], d4: ["d7d5", "g8f6"], c4: ["e7e5", "g8f6"], Nf3: ["d7d5", "g8f6"], "e4 e5 Nf3": ["b8c6"], "e4 c5 Nf3": ["d7d6", "b8c6"], "e4 e6 d4": ["d7d5"], "e4 c6 d4": ["d7d5"], "d4 d5 c4": ["e7e6", "c7c6"], "d4 Nf6 c4": ["e7e6", "g7g6"] };

self.onmessage = (e: MessageEvent<{ fen: string; line: string; seen: string[]; elo: number; id: number }>) => {
  const { fen, line, seen, elo, id } = e.data, reply = (m: string, depth: number) => self.postMessage({ id, move: { from: m.slice(0, 2), to: m.slice(2, 4), promotion: "q" }, depth, nodes }), pick = BOOK[line];
  if (pick) return void setTimeout(() => reply(pick[(Math.random() * pick.length) | 0], 0), 450);
  const been = new Map<string, number>(); for (const f of seen) { load(f); const k = `${h1},${h2}`; been.set(k, (been.get(k) ?? 0) + 1); }
  load(fen); table = new Map(); nodes = 0; stop = performance.now() + (elo < 1800 ? 500 : 1100);
  // A lower rating looks fewer moves ahead, judges positions less exactly, and now and then plays the first thing it sees.
  const weak = Math.max(0, (2000 - elo) / 1600), deep = elo >= 2000 ? 24 : elo >= 1800 ? 5 : elo >= 1500 ? 4 : elo >= 1200 ? 3 : elo >= 800 ? 2 : 1, noise = 300 * weak ** 1.6, slip = 0.3 * weak ** 2.4;
  let list: [number, number][] = []; for (const m of sorted(gen(true))) { const u = make(m); if (u) { undo(m, u); list.push([m, 0]); } }
  let best = list[0][0], depth = 0;
  try {
    for (let d = 1; d <= deep; d++) {
      let a = -1e6; const next: [number, number][] = [];
      for (const [m] of list) { const u = make(m)!; const again = (been.get(`${h1},${h2}`) ?? 0) > 1; const v = again ? 0 : -search(d - 1, -1e6, noise ? 1e6 : -a + 1, 1); undo(m, u); next.push([m, v]); if (v > a) a = v; }
      list = next.sort((x, y) => y[1] - x[1]); best = list[0][0]; depth = d; if (Math.abs(list[0][1]) > 9e4) break;
    }
  } catch (x) { if (x !== "late") throw x; }
  if (noise && depth) { const top = list.map(([m, v]) => [m, Math.abs(v) > 9e4 ? v : v + (Math.random() - 0.5) * 2 * noise] as [number, number]).sort((x, y) => y[1] - x[1]); best = Math.random() < slip ? list[(Math.random() * list.length) | 0][0] : top[0][0]; }
  reply(name(best & 127) + name((best >> 7) & 127), depth);
};
export {};
