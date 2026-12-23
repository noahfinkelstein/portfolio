"use client";
import { Chess, type PieceSymbol, type Square } from "chess.js";
import { useCallback, useEffect, useRef, useState } from "react";
import { usePixels } from "@/lib/usePixels";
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
const LINES = { start: "You’ve got white.", think: "Hmm.", check: "Check.", take: "I’ll take that.", ouch: "I was using that.", win: "Checkmate. Good game!", lose: "You got me. Again?", draw: "A draw. I’ll take it.", move: ["Your move.", "Okay, your turn.", "Bold. Your move.", "Didn’t see that coming.", "I’ve had worse positions."] };
/** Me, in 26 by 28 pixels. */
function me(c: CanvasRenderingContext2D, t: number, m: { joy: number; busy: boolean }) {
  const r = (x: number, y: number, w: number, h: number, f: string) => { c.fillStyle = f; c.fillRect(x, y, w, h); };
  const hop = m.joy > 0 ? Math.round(Math.abs(Math.sin(t * 9)) * 2) : 0, y = 1 + (Math.sin(t * 1.8) > 0.6 ? 1 : 0) - hop, look = m.busy ? Math.round(Math.sin(t * 3)) : Math.round(Math.sin(t * 0.5) * 0.8), blink = t % 4.2 < 0.14;
  r(0, 0, 26, 28, "#8fb9cf"); r(0, 0, 26, 9, "#a9cfe0");
  r(3, 22 + y, 20, 8, "#6b1f24"); r(5, 21 + y, 16, 2, "#7d272c"); r(10, 19 + y, 6, 4, "#d79f7c"); r(9, 21 + y, 2, 5, "#551619"); r(15, 21 + y, 2, 5, "#551619"); r(12, 23 + y, 2, 5, "#e9ddd0");
  r(7, 7 + y, 12, 12, "#f0bd98"); r(8, 19 + y, 10, 1, "#e2a681"); r(6, 11 + y, 1, 3, "#e2a681"); r(19, 11 + y, 1, 3, "#e2a681");
  r(6, 3 + y, 14, 5, "#5d3a22"); r(8, 2 + y, 10, 1, "#5d3a22"); r(5, 5 + y, 2, 6, "#5d3a22"); r(19, 5 + y, 2, 6, "#5d3a22"); r(7, 8 + y, 4, 2, "#5d3a22"); r(12, 8 + y, 5, 1, "#5d3a22"); r(9, 3 + y, 5, 1, "#7d5232"); r(14, 5 + y, 4, 1, "#7d5232"); r(8, 6 + y, 3, 1, "#7d5232");
  for (const x of [9, 15]) { r(x - 1, 10 + y - (m.joy > 0 ? 1 : 0), 3, 1, "#4a2d1a"); if (blink) r(x - 1, 12 + y, 3, 1, "#c98f6c"); else { r(x - 1, 12 + y, 3, 2, "#ffffff"); r(x + look, 12 + y, 1, 2, "#33485a"); } }
  r(12, 13 + y, 2, 2, "#dd9f7b"); if (m.joy > 0) { r(10, 16 + y, 6, 2, "#ffffff"); r(10, 17 + y, 6, 1, "#b5584c"); } else if (m.busy) r(12, 17 + y, 3, 1, "#b5684f"); else { r(10, 16 + y, 1, 1, "#b5684f"); r(11, 17 + y, 5, 1, "#b5684f"); r(16, 16 + y, 1, 1, "#b5684f"); }
  if (m.busy) { r(16, 18 + y, 4, 3, "#f0bd98"); r(17, 21 + y, 4, 7, "#6b1f24"); }
}

export default function ChessGame() {
  const game = useRef(new Chess()), worker = useRef<Worker | null>(null), turn = useRef(0);
  const [, draw] = useState(0), [on, setOn] = useState(false), [pick, setPick] = useState<Square | null>(null), [say, setSay] = useState(LINES.start), [busy, setBusy] = useState(false), [elo, setElo] = useState(1400), [last, setLast] = useState<string[]>([]);
  const mood = useRef({ joy: 0, busy: false }); mood.current.busy = busy;
  const g = game.current, over = g.isGameOver();
  useEffect(() => () => worker.current?.terminate(), []);

  const wrap = useCallback(() => {
    const q = game.current;
    if (q.isCheckmate()) { const won = q.turn() === "b"; setSay(won ? LINES.lose : LINES.win); if (!won) mood.current.joy = 3; return true; }
    if (q.isGameOver()) { setSay(LINES.draw); return true; }
    return false;
  }, []);
  const reply = useCallback(() => {
    worker.current ??= new Worker(new URL("./chess.worker.ts", import.meta.url));
    const id = ++turn.current; setBusy(true); setSay(LINES.think);
    worker.current.onmessage = (e: MessageEvent<{ id: number; move: { from: string; to: string; promotion?: string } }>) => {
      if (e.data.id !== turn.current) return;
      const m = game.current.move(e.data.move); setBusy(false); setLast([m.from, m.to]); draw((n) => n + 1);
      if (m.captured) mood.current.joy = 1; if (!wrap()) setSay(game.current.isCheck() ? LINES.check : m.captured ? LINES.take : LINES.move[Math.floor(Math.random() * LINES.move.length)]);
    };
    worker.current.onerror = () => { setBusy(false); setSay("I lost my train of thought. Try a new game."); };
    const q = game.current; worker.current.postMessage({ fen: q.fen(), line: q.history().join(" "), seen: q.history({ verbose: true }).map((m) => m.after), elo, id });
  }, [elo, wrap]);
  const begin = () => { turn.current++; game.current = new Chess(); setOn(true); setPick(null); setLast([]); setBusy(false); setSay(LINES.start); draw((n) => n + 1); };
  const tap = (sq: Square) => {
    if (!on) setOn(true);
    if (busy || over) return;
    const p = g.get(sq);
    if (p?.color === "w") return setPick(pick === sq ? null : sq);
    if (!pick || !g.moves({ square: pick, verbose: true }).some((m) => m.to === sq)) return setPick(null);
    const m = g.move({ from: pick, to: sq, promotion: "q" }); setPick(null); setLast([m.from, m.to]); draw((n) => n + 1);
    if (!wrap()) { reply(); if (m.captured) setSay(LINES.ouch); }
  };
  const back = () => { if (busy) { turn.current++; setBusy(false); g.undo(); } else { g.undo(); g.undo(); } setLast([]); setPick(null); setSay("Fine, take it back."); draw((n) => n + 1); };
  const dots = pick ? new Set(g.moves({ square: pick, verbose: true }).map((m) => m.to as string)) : new Set<string>();
  const face = usePixels((c, time, dt) => { const m = mood.current; m.joy = Math.max(0, m.joy - dt); me(c, time, m); }, { fps: 12 });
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
        <div className={css.bot}><canvas ref={face} width={26} height={28} aria-hidden="true" /><p role="status" className={css.say}>{on ? say : "Fancy a game? You’ve got white."}</p></div>
        <label className={css.elo}><span>How well I play <output>{elo}</output></span><input type="range" min={400} max={2000} step={100} value={elo} onChange={(e) => setElo(+e.target.value)} aria-valuetext={`Rated about ${elo}`} /><span className={css.ends}><small>Half asleep</small><small>Tournament day</small></span></label>
        <div className={css.tools}>
          {on ? <button className="btn primary" onClick={begin}>New game</button> : null}
          {on ? <button className="btn" onClick={back} disabled={!g.history().length || (g.history().length < 2 && !busy)}>Undo</button> : null}
        </div>
        {on && g.history().length ? <p className={css.moves}>{g.history().reduce<string[]>((a, m, i) => { if (i % 2) a[a.length - 1] += ` ${m}`; else a.push(`${i / 2 + 1}. ${m}`); return a; }, []).slice(-6).join("  ")}</p> : null}
      </div>
    </div>
  );
}
