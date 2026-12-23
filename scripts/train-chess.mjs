/* Teaches the board on the home page to play like me.
   Usage: npm run chess  (Node 22.6 or later)
   1. Downloads my public games from chess.com.
   2. Counts the openings I play, from both sides, and saves the ones I repeat.
   3. For thousands of my real moves, scores every move I could have made, then fits weights
      so the moves I chose come out most likely. A tenth of the games is held back as a test.
   The result is public/chess/noah.json. Raw games stay out of the repo. */
import { Chess } from "chess.js";
import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
import { FEATURES, look } from "../src/lib/engine.ts";

const USER = (process.env.CHESS_USER || "PrometheanFeat").toLowerCase(), CACHE = process.env.CHESS_CACHE || ".chess-cache", LIMIT = +(process.env.CHESS_POSITIONS || 16000), DEPTH = +(process.env.CHESS_DEPTH || 3);

if (!isMainThread) {
  for (const p of workerData.part) { const { list } = look(p.fen, workerData.depth, p.last, p.mine); const i = list.findIndex((l) => l.uci === p.uci); if (i >= 0 && list.length > 1) parentPort.postMessage({ i, test: p.test, f: list.map((l) => l.f), loss: Math.min(1000, list[0].v - list[i].v) }); }
  parentPort.postMessage(null);
} else {
  const get = async (u) => { const r = await fetch(u, { headers: { "user-agent": "noahfinkelstein.com chess page" } }); if (!r.ok) throw new Error(`${r.status} ${u}`); return r.json(); };
  mkdirSync(CACHE, { recursive: true });
  const { archives } = await get(`https://api.chess.com/pub/player/${USER}/games/archives`), games = [];
  for (const [n, u] of archives.entries()) {
    const f = `${CACHE}/${u.slice(-7).replace("/", "_")}.json`; let d;
    if (existsSync(f) && n < archives.length - 1) d = JSON.parse(readFileSync(f, "utf8")); else { d = await get(u); writeFileSync(f, JSON.stringify(d)); }
    games.push(...d.games.filter((g) => g.rules === "chess" && (g.time_class === "rapid" || g.time_class === "blitz") && g.pgn));
  }
  const book = new Map(), pool = []; let used = 0; const recent = Date.now() / 1000 - 2 * 365 * 86400;
  games.forEach((g, gi) => {
    const me = g.white.username.toLowerCase() === USER ? "w" : "b", c = new Chess(); try { c.loadPgn(g.pgn); } catch { return; }
    const clocks = [...g.pgn.matchAll(/%clk (\d+):(\d+):([\d.]+)/g)].map((m) => +m[1] * 3600 + +m[2] * 60 + +m[3]), hist = c.history({ verbose: true }); used++;
    hist.forEach((m, i) => {
      if (m.color !== me) return; const uci = m.from + m.to;
      if (i < 20) { const k = m.before.split(" ").slice(0, 3).join(" "); if (!book.has(k)) book.set(k, {}); const o = book.get(k); o[uci] = (o[uci] || 0) + (g.end_time > recent && g.time_class === "rapid" ? 3 : 1); }
      if (g.time_class === "rapid" && g.end_time > recent && i >= 10 && (clocks[i] ?? 99) > 30 && (!m.promotion || m.promotion === "q")) pool.push({ fen: m.before, uci, last: i ? hist[i - 1].from + hist[i - 1].to : "", mine: i > 1 ? hist[i - 2].from + hist[i - 2].to : "", test: gi % 10 === 0 });
    });
  });
  const lines = {}; for (const [k, o] of book) { const keep = Object.entries(o).filter(([, n]) => n >= 3).sort((a, b) => b[1] - a[1]).slice(0, 4), all = Object.values(o).reduce((a, b) => a + b, 0); if (keep.length && all >= 6) lines[k] = Object.fromEntries(keep); }
  // An even spread over the whole pool, the same on every run.
  const step = Math.max(1, pool.length / LIMIT), picked = Array.from({ length: Math.min(LIMIT, pool.length) }, (_, i) => pool[Math.floor(i * step)]);
  console.log(`${used} games, ${Object.keys(lines).length} opening positions, ${picked.length} of ${pool.length} moves to learn from`);
  const rows = []; const threads = 2;
  await Promise.all(Array.from({ length: threads }, (_, t) => new Promise((ok, no) => { const w = new Worker(new URL(import.meta.url), { workerData: { depth: DEPTH, part: picked.filter((_, i) => i % threads === t) } }); w.on("message", (r) => { if (r) { rows.push(r); if (rows.length % 4000 === 0) console.log(`  ${rows.length} looked at`); } else ok(); }); w.on("error", no); })));
  const train = rows.filter((r) => !r.test), test = rows.filter((r) => r.test), n = FEATURES.length; let w = new Array(n).fill(0); w[0] = 1;
  const probs = (r, w) => { const s = r.f.map((f) => f.reduce((a, x, i) => a + x * w[i], 0)), top = Math.max(...s), e = s.map((x) => Math.exp(x - top)), z = e.reduce((a, b) => a + b, 0); return e.map((x) => x / z); };
  // Plain Adam on the chance of my real move, with a little shrinkage.
  const m1 = new Array(n).fill(0), m2 = new Array(n).fill(0); let k = 0;
  for (let ep = 0; ep < 30; ep++) for (let b = 0; b < train.length; b += 256) {
    const gr = w.map((x) => x * 1e-4), part = train.slice(b, b + 256); for (const r of part) { const p = probs(r, w); r.f.forEach((f, j) => { const c = (p[j] - (j === r.i ? 1 : 0)) / part.length; for (let i = 0; i < n; i++) gr[i] += c * f[i]; }); }
    k++; const lr = ep < 15 ? 0.03 : 0.008; for (let i = 0; i < n; i++) { m1[i] = 0.9 * m1[i] + 0.1 * gr[i]; m2[i] = 0.999 * m2[i] + 0.001 * gr[i] ** 2; w[i] -= (lr * (m1[i] / (1 - 0.9 ** k))) / (Math.sqrt(m2[i] / (1 - 0.999 ** k)) + 1e-8); }
  }
  const judge = (set, w) => { let hit = 0, engine = 0, ll = 0, mine = 0, his = 0, blunder = 0, blunderM = 0; for (const r of set) { const p = probs(r, w), best = p.indexOf(Math.max(...p)); if (best === r.i) hit++; if (r.i === 0) engine++; ll += Math.log(p[r.i]); his += Math.min(5, r.loss / 100); mine += p.reduce((a, x, j) => a + x * Math.min(5, r.f[j][1]), 0); if (r.loss >= 200) blunder++; blunderM += p.reduce((a, x, j) => a + (r.f[j][1] >= 2 ? x : 0), 0); } const N = set.length, q = (x) => +(x / N).toFixed(4); return { moves: N, match: q(hit), searchOnly: q(engine), logLik: q(ll), myLoss: q(his), modelLoss: q(mine), myBlunders: q(blunder), modelBlunders: q(blunderM) }; };
  const report = judge(test, w); console.log("train", judge(train, w)); console.log("held out", report); FEATURES.forEach((f, i) => console.log(f.padEnd(10), w[i].toFixed(3)));
  mkdirSync("public/chess", { recursive: true });
  writeFileSync("public/chess/noah.json", JSON.stringify({ user: process.env.CHESS_USER || "PrometheanFeat", made: new Date().toISOString().slice(0, 10), games: used, learned: train.length, depth: DEPTH, report, weights: Object.fromEntries(FEATURES.map((f, i) => [f, +w[i].toFixed(4)])), book: lines }));
}
