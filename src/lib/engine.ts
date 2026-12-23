/* The search behind the board. A small engine of its own: 0x88 board, alpha-beta with a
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

/* What each legal move looks like at a glance. The weights on these were fitted to my own
   games (scripts/train-chess.mjs), so the choice below leans the way I lean. */
export const FEATURES = ["deep", "loss", "quick", "capture", "grab", "recapture", "check", "castle", "pawn", "knight", "bishop", "rook", "queen", "king", "centre", "forward", "back", "again", "hangs", "saves", "attack", "slip"] as const;
export type Look = { uci: string; v: number; f: number[] };
const win = (v: number) => Math.tanh(v / 420);
export function look(fen: string, depth: number, last: string, mine: string, been?: Map<string, number>, ms = 0): { list: Look[]; depth: number } {
  load(fen); table = new Map(); nodes = 0; stop = ms ? performance.now() + ms : Infinity;
  const base = score(), to = last ? sq(last.slice(2, 4)) : -1, prev = mine ? sq(mine.slice(2, 4)) : -1, me = side, foe = kings[side > 0 ? 0 : 1];
  type Row = { m: number; v: number; f: number[] };
  let rows: Row[] = [];
  for (const m of sorted(gen(true))) {
    const f = m & 127, t = (m >> 7) & 127, p = Math.abs(bd[f]), cap = m >> 14 === 2 ? P : Math.abs(bd[t]), risk = hit(f, -side); const u = make(m); if (!u) continue;
    const quick = -score(), check = hit(kings[side > 0 ? 1 : 0], -side), hung = hit(t, side) && (!hit(t, -side) || VAL[p] > VAL[cap] + 50); undo(m, u);
    const fwd = ((f >> 4) - (t >> 4)) * me, near = (s: number) => Math.max(Math.abs((s & 7) - (foe & 7)), Math.abs((s >> 4) - (foe >> 4))), mid = (s: number) => -(Math.abs((s & 7) - 3.5) + Math.abs((s >> 4) - 3.5)), is = (x: boolean) => (x ? 1 : 0);
    rows.push({ m, v: 0, f: [0, 0, (quick - base) / 100, is(cap > 0), cap ? VAL[cap] / 300 : 0, is(cap > 0 && t === to), is(check), is(m >> 14 === 3), is(p === P), is(p === N), is(p === B), is(p === R), is(p === Q), is(p === K && m >> 14 !== 3), (mid(t) - mid(f)) / 3, Math.max(0, fwd) / 3, Math.max(0, -fwd) / 3, is(f === prev), is(hung), is(risk && !hung), (near(f) - near(t)) / 4, 0] });
  }
  let done = 0;
  try {
    for (let d = 1; d <= depth; d++) {
      const vs: number[] = [];
      for (const r of rows) { const u = make(r.m)!; const again = (been?.get(`${h1},${h2}`) ?? 0) > 1; try { vs.push(again ? 0 : -search(d - 1, -1e6, 1e6, 1)); } finally { if (stop === Infinity || performance.now() <= stop) undo(r.m, u); } }
      rows.forEach((r, i) => { r.v = vs[i]; }); rows.sort((a, b) => b.v - a.v); done = d;
    }
  } catch (x) { if (x !== "late") throw x; load(fen); }
  const top = rows.length ? rows[0].v : 0;
  rows.forEach((r) => { r.f[0] = win(r.v) * 4; r.f[1] = Math.min(6, (top - r.v) / 100); r.f[21] = Math.log1p(Math.min(12, (top - r.v) / 50)); });
  return { list: rows.map((r) => ({ uci: name(r.m & 127) + name((r.m >> 7) & 127), v: r.v, f: r.f })), depth: done };
}
/** Positions already on the board, counted, so a repeat is seen as a draw. */
export function visits(seen: string[]) { const been = new Map<string, number>(); for (const f of seen) { load(f); const k = `${h1},${h2}`; been.set(k, (been.get(k) ?? 0) + 1); } return been; }
export const count = () => nodes;
