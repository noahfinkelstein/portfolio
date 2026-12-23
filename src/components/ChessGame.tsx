"use client";
import { Chess, type PieceSymbol, type Square } from "chess.js";
import { useCallback, useEffect, useRef, useState } from "react";
import { lightAt, make, Pen, drawRook } from "@/scene/render";
import { blit, usePixels } from "@/lib/usePixels";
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
/** A knight's tour, found with Warnsdorff's rule. Shown until a game starts. */
const TOUR = (() => {
  const seen = new Set<number>(), out: number[] = [], next = (i: number) => [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]].map(([a, b]) => [(i % 8) + a, ((i / 8) | 0) + b]).filter(([x, y]) => x >= 0 && y >= 0 && x < 8 && y < 8).map(([x, y]) => y * 8 + x).filter((j) => !seen.has(j));
  let i = 0; for (;;) { seen.add(i); out.push(i); const n = next(i).sort((a, b) => next(a).length - next(b).length); if (!n.length) return out; i = n[0]; }
})();
const LINES = { start: "I'm a rook. You can have white.", think: "Thinking.", check: "Check.", take: "I'll take that.", ouch: "I was using that.", win: "Checkmate. Good game!", lose: "You got me. Again?", draw: "A draw. I can live with that.", move: ["Your move.", "Hm. Your move.", "Bold. Your move.", "Okay, your turn."] };

export default function ChessGame() {
  const game = useRef(new Chess()), worker = useRef<Worker | null>(null), turn = useRef(0);
  const [, draw] = useState(0), [on, setOn] = useState(false), [pick, setPick] = useState<Square | null>(null), [say, setSay] = useState(LINES.start), [busy, setBusy] = useState(false), [easy, setEasy] = useState(false), [last, setLast] = useState<string[]>([]), [step, setStep] = useState(1);
  const mood = useRef({ joy: 0, busy: false }); mood.current.busy = busy;
  const g = game.current, over = g.isGameOver();
  useEffect(() => () => worker.current?.terminate(), []);
  useEffect(() => { if (on || matchMedia("(prefers-reduced-motion: reduce)").matches) { if (!on) setStep(64); return; } const id = setInterval(() => { if (!document.hidden) setStep((s) => (s >= 74 ? 1 : s + 1)); }, 170); return () => clearInterval(id); }, [on]);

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
    worker.current.onerror = () => { setBusy(false); setSay("My brain didn’t load. Try a new game."); };
    const q = game.current; worker.current.postMessage({ fen: q.fen(), line: q.history().join(" "), seen: q.history({ verbose: true }).map((m) => m.after), easy, id });
  }, [easy, wrap]);
  const begin = () => { turn.current++; game.current = new Chess(); setOn(true); setPick(null); setLast([]); setBusy(false); setSay(LINES.start); draw((n) => n + 1); };
  const tap = (sq: Square) => {
    if (!on) return begin();
    if (busy || over) return;
    const p = g.get(sq);
    if (p?.color === "w") return setPick(pick === sq ? null : sq);
    if (!pick || !g.moves({ square: pick, verbose: true }).some((m) => m.to === sq)) return setPick(null);
    const m = g.move({ from: pick, to: sq, promotion: "q" }); setPick(null); setLast([m.from, m.to]); draw((n) => n + 1);
    if (!wrap()) { reply(); if (m.captured) setSay(LINES.ouch); }
  };
  const back = () => { if (busy) { turn.current++; setBusy(false); g.undo(); } else { g.undo(); g.undo(); } setLast([]); setPick(null); setSay("Fine, take it back."); draw((n) => n + 1); };
  const dots = pick ? new Set(g.moves({ square: pick, verbose: true }).map((m) => m.to as string)) : new Set<string>();
  const face = usePixels((c, t, dt) => { const m = mood.current; m.joy = Math.max(0, m.joy - dt); const b = make(28, 30), p = new Pen(b, 0, 0, { ...lightAt(40, false), night: 0 }); p.rect(0, 28, 28, 2, [90, 96, 130]); drawRook(p, 8, 28, t, { look: m.busy ? Math.sin(t * 5) : Math.sin(t * 0.6) * 0.5 - 0.4, joy: m.joy, rolling: m.busy }); blit(c, b); }, { fps: 16 });
  const board = g.board(), path = TOUR.slice(0, Math.min(step, 64));
  return (
    <div className={css.wrap}>
      <div className={css.board} role="group" aria-label="Chess board. You play white.">
        {board.flatMap((row, y) => row.map((p, x) => {
          const sq = `${"abcdefgh"[x]}${8 - y}` as Square;
          return <button key={sq} onClick={() => tap(sq)} className={css.sq} data-dark={(x + y) % 2 === 1 || undefined} data-pick={pick === sq || undefined} data-last={last.includes(sq) || undefined} data-dot={dots.has(sq) ? (p ? "take" : "go") : undefined}
            aria-label={`${sq}${on && p ? `, ${p.color === "w" ? "white" : "black"} ${NAMES[p.type]}` : ""}${dots.has(sq) ? ", can move here" : ""}`}>{on && p ? <Piece type={p.type} color={p.color} /> : null}</button>;
        }))}
        {!on ? <svg className={css.tour} viewBox="0 0 8 8" aria-hidden="true"><polyline points={path.map((i) => `${(i % 8) + 0.5},${((i / 8) | 0) + 0.5}`).join(" ")} />{path.map((i) => <rect key={i} x={(i % 8) + 0.42} y={((i / 8) | 0) + 0.42} width="0.16" height="0.16" />)}</svg> : null}
        {!on ? <span className={css.runner} style={{ transform: `translate(${(path[path.length - 1] % 8) * 100}%, ${((path[path.length - 1] / 8) | 0) * 100}%)` }}><Piece type="n" color="w" /></span> : null}
      </div>
      <div className={css.side}>
        <div className={css.bot}><canvas ref={face} width={28} height={30} aria-hidden="true" /><p role="status" className={css.say}>{on ? say : "Fancy a game?"}</p></div>
        <p>{on ? "Tap a piece, then a square. Pawns turn into queens." : "That’s a knight’s tour: every square, exactly once. Press play and the rook takes the other side of the board."}</p>
        <div className={css.tools}>
          <button className="btn primary" onClick={begin}>{on ? "New game" : "Play the rook"}</button>
          {on ? <button className="btn" onClick={back} disabled={!g.history().length || (g.history().length < 2 && !busy)}>Undo</button> : null}
          <label className={css.easy}><input type="checkbox" checked={easy} onChange={(e) => setEasy(e.target.checked)} />Go easy on me</label>
        </div>
        {on && g.history().length ? <p className={css.moves}>{g.history().reduce<string[]>((a, m, i) => { if (i % 2) a[a.length - 1] += ` ${m}`; else a.push(`${i / 2 + 1}. ${m}`); return a; }, []).slice(-6).join("  ")}</p> : null}
      </div>
    </div>
  );
}
