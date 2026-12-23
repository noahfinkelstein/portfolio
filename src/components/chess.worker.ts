/* Chooses my move. Openings come from my own games; after that, every legal move is searched and then
   weighed with numbers fitted to thousands of moves I really played. See scripts/train-chess.mjs. */
import { FEATURES, count, look, visits } from "../lib/engine";
type Model = { weights: Record<string, number>; book: Record<string, Record<string, number>> };
type Ask = { fen: string; seen: string[]; last: string; mine: string; elo: number; home: number; id: number };
let model: Promise<Model> | null = null;
const roll = <T,>(items: [T, number][]) => { let r = Math.random() * items.reduce((a, [, n]) => a + n, 0); for (const [x, n] of items) if ((r -= n) <= 0) return x; return items[0][0]; };
const SKILL = new Set(["deep", "loss", "quick", "slip", "hangs"]);

self.onmessage = async (e: MessageEvent<Ask>) => {
  const { fen, seen, last, mine, elo, home, id } = e.data;
  const { weights, book } = await (model ??= fetch("/chess/noah.json").then((r) => { if (!r.ok) throw new Error("no model"); return r.json(); }));
  const reply = (uci: string, v: number, known: boolean) => self.postMessage({ id, move: { from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: "q" }, v, known, nodes: count() });
  const lines = book[fen.split(" ").slice(0, 3).join(" ")];
  if (lines) return reply(roll(Object.entries(lines)), 0, true);
  // At my own rating this is exactly the fitted model. Below it I look less far and care less; above it, more.
  const up = Math.max(0, elo - home) / 500, down = Math.max(0, home - elo) / Math.max(1, home - 400);
  const depth = up > 0.7 ? 5 : up > 0.25 ? 4 : down > 0.75 ? 1 : down > 0.4 ? 2 : 3, skill = down ? 1 - 0.8 * down : 1 + 7 * up, taste = 1 / (1 + 2 * up);
  const { list } = look(fen, depth, last, mine, visits(seen), up ? 1400 : 1000);
  const s = list.map((m) => m.f.reduce((a, x, i) => { const k = FEATURES[i]; return a + x * (weights[k] ?? 0) * (SKILL.has(k) ? skill : taste); }, 0)), top = Math.max(...s);
  const odds = s.map((x) => Math.exp(x - top)), sum = odds.reduce((a, b) => a + b, 0), floor = down > 0.4 ? 0.004 : 0.02;
  const pick = roll(list.map((m, i) => [m, odds[i] / sum < floor && odds[i] < 1 ? 0 : odds[i]] as [typeof m, number]));
  reply(pick.uci, list[0].v, false);
};
export {};
