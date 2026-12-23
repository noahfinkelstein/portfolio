"use client";
import { Chess, type PieceSymbol, type Square } from "chess.js";
import { useCallback, useEffect, useRef, useState } from "react";
import Me from "./Me";
import css from "./ChessGame.module.css";

const ART: Record<PieceSymbol, string[]> = {
  p: ["...........", "...........", "....xxx....", "...xxxxx...", "...xxxxx...", "....xxx....", "...xxxxx...", "....xxx....", "....xxx....", "...xxxxx...", "..xxxxxxx..", "..xxxxxxx.."],
  r: ["...........", ".xx.xxx.xx.", ".xx.xxx.xx.", ".xxxxxxxxx.", "..xxxxxxx..", "...xxxxx...", "...xxxxx...", "...xxxxx...", "...xxxxx...", "..xxxxxxx..", ".xxxxxxxxx.", ".xxxxxxxxx."],
  n: ["...........", "....x.x....", "...xxxxx...", "..xxxxxxx..", ".xxxoxxxx..", ".xxxxxxxxx.", ".xx.xxxxxx.", "...xxxxxxx.", "..xxxxxxx..", "..xxxxxxx..", ".xxxxxxxxx.", ".xxxxxxxxx."],
  b: [".....x.....", "....xxx....", "...xxoxx...", "...xoxxx...", "...xxxxx...", "....xxx....", "...xxxxx...", "....xxx....", "....xxx....", "...xxxxx...", ".xxxxxxxxx.", ".xxxxxxxxx."],
  q: [".x...x...x.", ".x..xxx..x.", ".xx.xxx.xx.", ".xxxxxxxxx.", "..xxxxxxx..", "..xxxxxxx..", "...xxxxx...", "...xxxxx...", "...xxxxx...", "..xxxxxxx..", ".xxxxxxxxx.", ".xxxxxxxxx."],
  k: [".....x.....", "....xxx....", ".....x.....", ".xxx.x.xxx.", "xxxxxxxxxxx", "xxxxxxxxxxx", ".xxxxxxxxx.", "..xxxxxxx..", "...xxxxx...", "..xxxxxxx..", ".xxxxxxxxx.", ".xxxxxxxxx."],
};
const PATHS = Object.fromEntries(Object.entries(ART).map(([k, rows]) => {
  const on = new Set<string>(), eye: string[] = []; rows.forEach((r, y) => [...r].forEach((c, x) => { if (c !== ".") on.add(`${x},${y}`); if (c === "o") eye.push(`${x},${y}`); }));
  const edge = new Set<string>(eye); on.forEach((p) => { const [x, y] = p.split(",").map(Number); for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const q = `${x + i},${y + j}`; if (!on.has(q)) edge.add(q); } });
  const d = (s: Iterable<string>) => [...s].map((p) => { const [x, y] = p.split(","); return `M${x} ${y}h1v1h-1z`; }).join("");
  return [k, { body: d([...on].filter((p) => !edge.has(p))), edge: d(edge) }];
})) as Record<PieceSymbol, { body: string; edge: string }>;
const NAMES: Record<PieceSymbol, string> = { p: "pawn", n: "knight", b: "bishop", r: "rook", q: "queen", k: "king" };
export function Piece({ type, color }: { type: PieceSymbol; color: "w" | "b" }) {
  return <svg viewBox="-1 -1 13 14" shapeRendering="crispEdges" aria-hidden="true"><path d={PATHS[type].edge} fill={color === "w" ? "#2b2430" : "#f3e3c8"} /><path d={PATHS[type].body} fill={color === "w" ? "#fffaf0" : "#2b2430"} /></svg>;
}
const LINES = { think: "hmm…", check: "check!", take: "i’ll take that.", ouch: "hey, i was using that.", win: "checkmate. good game!", lose: "you got me. again?", draw: "a draw. i’ll take it.", move: ["your move.", "okay, your turn.", "bold. your move.", "didn’t see that coming.", "i’ve had worse positions."] };

export default function ChessGame({ line, rating }: { line: string; rating: string }) {
  const game = useRef(new Chess()), worker = useRef<Worker | null>(null), turn = useRef(0);
  const [, draw] = useState(0), [on, setOn] = useState(false), [pick, setPick] = useState<Square | null>(null), [say, setSay] = useState(line), [busy, setBusy] = useState(false), [elo, setElo] = useState(() => Math.min(2000, Math.max(400, Math.round((Number(rating) || 1400) / 100) * 100))), [last, setLast] = useState<string[]>([]);
  const [joy, setJoy] = useState(0);
  const g = game.current, over = g.isGameOver();
  useEffect(() => () => worker.current?.terminate(), []);

  const wrap = useCallback(() => {
    const q = game.current;
    if (q.isCheckmate()) { const won = q.turn() === "b"; setSay(won ? LINES.lose : LINES.win); if (!won) setJoy((j) => j + 1); return true; }
    if (q.isGameOver()) { setSay(LINES.draw); return true; }
    return false;
  }, []);
  const reply = useCallback(() => {
    worker.current ??= new Worker(new URL("./chess.worker.ts", import.meta.url));
    const id = ++turn.current, from = performance.now(); setBusy(true); setSay(LINES.think);
    worker.current.onmessage = (e: MessageEvent<{ id: number; move: { from: string; to: string; promotion?: string } }>) => {
      if (e.data.id !== turn.current) return;
      // Even the quick answers get a moment's thought.
      setTimeout(() => {
        if (id !== turn.current) return;
        const m = game.current.move(e.data.move); setBusy(false); setLast([m.from, m.to]); draw((n) => n + 1);
        if (m.captured) setJoy((j) => j + 1); if (!wrap()) setSay(game.current.isCheck() ? LINES.check : m.captured ? LINES.take : LINES.move[Math.floor(Math.random() * LINES.move.length)]);
      }, Math.max(0, 1000 - (performance.now() - from)));
    };
    worker.current.onerror = () => { setBusy(false); setSay("i lost my train of thought. try a new game."); };
    const q = game.current; worker.current.postMessage({ fen: q.fen(), line: q.history().join(" "), seen: q.history({ verbose: true }).map((m) => m.after), elo, id });
  }, [elo, wrap]);
  const begin = () => { turn.current++; game.current = new Chess(); setOn(true); setPick(null); setLast([]); setBusy(false); setSay(line); draw((n) => n + 1); };
  const tap = (sq: Square) => {
    if (!on) setOn(true);
    if (busy || over) return;
    const p = g.get(sq);
    if (p?.color === "w") return setPick(pick === sq ? null : sq);
    if (!pick || !g.moves({ square: pick, verbose: true }).some((m) => m.to === sq)) return setPick(null);
    const m = g.move({ from: pick, to: sq, promotion: "q" }); setPick(null); setLast([m.from, m.to]); draw((n) => n + 1);
    if (!wrap()) { reply(); if (m.captured) setSay(LINES.ouch); }
  };
  const back = () => { if (busy) { turn.current++; setBusy(false); g.undo(); } else { g.undo(); g.undo(); } setLast([]); setPick(null); setSay("fine, take it back."); draw((n) => n + 1); };
  const dots = pick ? new Set(g.moves({ square: pick, verbose: true }).map((m) => m.to as string)) : new Set<string>();
  const board = g.board();
  return (
    <div className={css.wrap}>
      <div className={css.board} role="group" aria-label="Chess board. You play white.">
        {board.flatMap((row, y) => row.map((p, x) => {
          const sq = `${"abcdefgh"[x]}${8 - y}` as Square;
          return <button key={sq} onClick={() => tap(sq)} className={css.sq} data-dark={(x + y) % 2 === 1 || undefined} data-pick={pick === sq || undefined} data-last={last.includes(sq) || undefined} data-dot={dots.has(sq) ? (p ? "take" : "go") : undefined}
            aria-label={`${sq}${p ? `, ${p.color === "w" ? "white" : "black"} ${NAMES[p.type]}` : ""}${dots.has(sq) ? ", can move here" : ""}`}>{p ? <Piece type={p.type} color={p.color} /> : null}</button>;
        }))}
      </div>
      <div className={css.side}>
        <div className={css.bot}><Me busy={busy} joy={joy} say={say} /><p role="status" className={css.say}>{say}</p></div>
        <label className={css.elo}><span>My rating <output>{elo}</output></span><input type="range" min={400} max={2000} step={100} value={elo} onChange={(e) => setElo(+e.target.value)} aria-valuetext={`Rated about ${elo}`} /></label>
        <div className={css.tools}>
          {on ? <button className="btn primary" onClick={begin}>New game</button> : null}
          {on ? <button className="btn" onClick={back} disabled={!g.history().length || (g.history().length < 2 && !busy)}>Undo</button> : null}
        </div>
        {on && g.history().length ? <p className={css.moves}>{g.history().reduce<string[]>((a, m, i) => { if (i % 2) a[a.length - 1] += ` ${m}`; else a.push(`${i / 2 + 1}. ${m}`); return a; }, []).slice(-6).join("  ")}</p> : null}
      </div>
    </div>
  );
}
