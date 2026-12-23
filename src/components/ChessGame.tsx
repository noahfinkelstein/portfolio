"use client";
import { Chess, type PieceSymbol, type Square } from "chess.js";
import { useCallback, useEffect, useRef, useState } from "react";
import Me, { type Mood } from "./Me";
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
const LINES = { think: ["hmm…", "let me see…", "okay okay…"], known: ["i know this one."], check: "check!", take: ["i’ll take that.", "thank you.", "yoink."], ouch: ["hey, i was using that.", "ow.", "okay, rude."], checked: "uh oh.", win: "checkmate. good game!", lose: "you got me. again?", draw: "a draw. i’ll take it.", move: ["your move.", "okay, your turn.", "bold. your move.", "didn’t see that coming.", "i’ve had worse positions."], ahead: ["i like my position.", "this is going well."], behind: ["this is fine.", "i’m not worried. are you worried?"] };
const any = <T,>(a: T | T[]) => (Array.isArray(a) ? a[Math.floor(Math.random() * a.length)] : a);
const VAL: Record<PieceSymbol, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

/** `rating` is my live rapid rating; the board starts there. */
export default function ChessGame({ line, rating, games, profile }: { line: string; rating: number; games: number; profile: string }) {
  const game = useRef(new Chess()), worker = useRef<Worker | null>(null), turn = useRef(0);
  const [, draw] = useState(0), [round, setRound] = useState(0), [on, setOn] = useState(false), [you, setYou] = useState<"w" | "b">("w"), [pick, setPick] = useState<Square | null>(null), [busy, setBusy] = useState(false), [elo, setElo] = useState(rating), [last, setLast] = useState<string[]>([]);
  const [me, setMe] = useState<{ say: string; mood: Mood; beat: number }>({ say: line, mood: "smile", beat: 0 });
  const act = useCallback((say: string | string[], mood: Mood | Mood[]) => setMe((m) => ({ say: any(say), mood: any(mood), beat: m.beat + 1 })), []);
  const g = game.current, over = g.isGameOver();
  useEffect(() => () => worker.current?.terminate(), []);
  // Left waiting, I get restless.
  useEffect(() => { if (busy) return; const t = setInterval(() => setMe((m) => ({ ...m, mood: any(["smile", "calm", "smirk", "happy"] as Mood[]) })), 9000); return () => clearInterval(t); }, [busy, me.beat]);

  const wrap = useCallback(() => {
    const q = game.current;
    if (q.isCheckmate()) { if (q.turn() === you) act(LINES.win, "laugh"); else act(LINES.lose, "worried"); return true; }
    if (q.isGameOver()) { act(LINES.draw, "happy"); return true; }
    return false;
  }, [act, you]);
  const reply = useCallback((said?: boolean) => {
    worker.current ??= new Worker(new URL("./chess.worker.ts", import.meta.url));
    const id = ++turn.current, from = performance.now(), q = game.current, h = q.history({ verbose: true }), uci = (k: number) => { const m = h[h.length - k]; return m ? m.from + m.to : ""; };
    setBusy(true); const wait = setTimeout(() => { if (id === turn.current) act(q.isCheck() ? LINES.checked : LINES.think, q.isCheck() ? "worried" : ["calm", "calm", "smirk"]); }, said ? 900 : 0);
    worker.current.onmessage = (e: MessageEvent<{ id: number; move: { from: string; to: string; promotion?: string }; v: number; known: boolean }>) => {
      if (e.data.id !== turn.current) return;
      // Even the quick answers get a moment's thought.
      setTimeout(() => {
        clearTimeout(wait); if (id !== turn.current) return;
        const m = game.current.move(e.data.move), v = e.data.v; setBusy(false); setLast([m.from, m.to]); draw((n) => n + 1);
        if (wrap()) return;
        if (game.current.isCheck()) act(LINES.check, "smirk"); else if (m.captured) act(LINES.take, VAL[m.captured] >= 5 ? "laugh" : "grin"); else if (e.data.known && Math.random() < 0.25) act(LINES.known, "smirk"); else if (v > 250) act(LINES.ahead, ["grin", "smirk"]); else if (v < -250) act(LINES.behind, ["worried", "calm"]); else act(LINES.move, ["smile", "happy", "smirk"]);
      }, Math.max(0, 1100 - (performance.now() - from)));
    };
    worker.current.onerror = () => { setBusy(false); act("i lost my train of thought. try a new game.", "worried"); };
    worker.current.postMessage({ fen: q.fen(), seen: h.map((m) => m.after), last: uci(1), mine: uci(2), elo, home: rating, id });
  }, [act, elo, rating, wrap]);
  const begin = (side = you) => { turn.current++; game.current = new Chess(); setOn(true); setYou(side); setPick(null); setLast([]); setBusy(false); act(line, "happy"); setRound((n) => n + 1); };
  // Playing black, I move first.
  useEffect(() => { if (round && you === "b") reply(true); }, [round]); // eslint-disable-line react-hooks/exhaustive-deps
  const tap = (sq: Square) => {
    if (!on) setOn(true);
    if (busy || over) return;
    const p = g.get(sq);
    if (p?.color === you) return setPick(pick === sq ? null : sq);
    if (!pick || !g.moves({ square: pick, verbose: true }).some((m) => m.to === sq)) return setPick(null);
    const m = g.move({ from: pick, to: sq, promotion: "q" }); setPick(null); setLast([m.from, m.to]); draw((n) => n + 1);
    if (wrap()) return;
    if (m.captured) act(LINES.ouch, "worried"); reply(!!m.captured);
  };
  const back = () => { if (busy) { turn.current++; setBusy(false); g.undo(); } else { g.undo(); g.undo(); } setLast([]); setPick(null); act("fine, take it back.", "smirk"); draw((n) => n + 1); };
  const dots = pick ? new Set(g.moves({ square: pick, verbose: true }).map((m) => m.to as string)) : new Set<string>();
  const board = you === "w" ? g.board() : g.board().map((r) => [...r].reverse()).reverse(), first = you === "b" ? 1 : 0;
  return (
    <div className={css.wrap}>
      <div className={css.board} role="group" aria-label={`Chess board. You play ${you === "w" ? "white" : "black"}.`}>
        {board.flatMap((row, y) => row.map((p, x) => {
          const sq = (you === "w" ? `${"abcdefgh"[x]}${8 - y}` : `${"hgfedcba"[x]}${y + 1}`) as Square;
          return <button key={sq} onClick={() => tap(sq)} className={css.sq} data-dark={(x + y) % 2 === 1 || undefined} data-pick={pick === sq || undefined} data-last={last.includes(sq) || undefined} data-dot={dots.has(sq) ? (p ? "take" : "go") : undefined}
            aria-label={`${sq}${p ? `, ${p.color === "w" ? "white" : "black"} ${NAMES[p.type]}` : ""}${dots.has(sq) ? ", can move here" : ""}`}>{p ? <Piece type={p.type} color={p.color} /> : null}</button>;
        }))}
      </div>
      <div className={css.side}>
        <div className={css.bot}><Me mood={me.mood} busy={busy} beat={me.beat} /><p role="status" className={css.say}>{me.say}</p></div>
        <p className={css.from}>Learned from {games.toLocaleString("en-US")} of <a href={profile} target="_blank" rel="me noopener">my chess.com games</a>: my openings, my rating, my mistakes.</p>
        <label className={css.elo}><span>{elo === rating ? "My real rating" : elo > rating ? "Me on a good day" : "Me, half asleep"} <output>{elo}</output></span><input type="range" min={400} max={2000} step={1} value={elo} onChange={(e) => { const v = Math.round(+e.target.value / 50) * 50; setElo(Math.abs(+e.target.value - rating) < 30 ? rating : v); }} aria-label="How strong I play" aria-valuetext={`Rated about ${elo}`} /></label>
        <div className={css.tools}>
          {on ? <button className="btn primary" onClick={() => begin()}>New game</button> : null}
          <button className="btn" onClick={() => begin(you === "w" ? "b" : "w")}>Play {you === "w" ? "black" : "white"}</button>
          {on ? <button className="btn" onClick={back} disabled={g.history().length <= first || (g.history().length < 2 + first && !busy)}>Undo</button> : null}
        </div>
        {on && g.history().length ? <p className={css.moves}>{g.history().reduce<string[]>((a, m, i) => { if (i % 2) a[a.length - 1] += ` ${m}`; else a.push(`${i / 2 + 1}. ${m}`); return a; }, []).slice(-6).join("  ")}</p> : null}
      </div>
    </div>
  );
}
