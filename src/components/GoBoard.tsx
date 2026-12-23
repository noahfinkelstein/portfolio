"use client";
import { useEffect, useRef } from "react";
/** A 9×9 Go board that plays itself: random legal moves, with real captures. */
const N = 9, S = 160, H = 100, CELL = 10, OX = 40, OY = 10;
export default function GoBoard() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current!, c = cv.getContext("2d")!;
    let b = new Int8Array(81), turn = 1, last = -1, moves = 0;
    const near = (i: number) => [i % N ? i - 1 : -1, i % N < 8 ? i + 1 : -1, i - N, i + N].filter((j) => j >= 0 && j < 81);
    const group = (g: Int8Array, i: number) => { const seen = new Set([i]), q = [i]; let lib = 0; for (const k of q) for (const j of near(k)) { if (!g[j]) lib++; else if (g[j] === g[i] && !seen.has(j)) { seen.add(j); q.push(j); } } return { q, lib }; };
    const play = () => {
      for (let tries = 0; tries < 90; tries++) {
        const i = last >= 0 && Math.random() < 0.55 ? near(last)[(Math.random() * near(last).length) | 0] : (Math.random() * 81) | 0;
        if (b[i] || near(i).every((j) => b[j] === turn)) continue;
        const g = b.slice(); g[i] = turn;
        for (const j of near(i)) if (g[j] === -turn) { const r = group(g, j); if (!r.lib) r.q.forEach((k) => (g[k] = 0)); }
        if (!group(g, i).lib) continue;
        b = g; last = i; turn = -turn; moves++; return;
      }
      moves = 99;
    };
    const draw = () => {
      c.fillStyle = "#26346e"; c.fillRect(0, 0, S, H);
      c.fillStyle = "#7d4f33"; c.fillRect(OX - 7, OY - 5, 96, 94); c.fillStyle = "#e3b56f"; c.fillRect(OX - 7, OY - 7, 96, 92);
      c.fillStyle = "#8a5f38"; for (let i = 0; i < N; i++) { c.fillRect(OX + i * CELL, OY, 1, 80); c.fillRect(OX, OY + i * CELL, 81, 1); }
      for (const [x, y] of [[2, 2], [6, 2], [4, 4], [2, 6], [6, 6]]) c.fillRect(OX + x * CELL - 1, OY + y * CELL - 1, 3, 3);
      b.forEach((v, i) => { if (!v) return; const x = OX + (i % N) * CELL, y = OY + ((i / N) | 0) * CELL;
        const disc = (col: string, dy: number) => { c.fillStyle = col; c.fillRect(x - 2, y - 4 + dy, 5, 9); c.fillRect(x - 4, y - 2 + dy, 9, 5); c.fillRect(x - 3, y - 3 + dy, 7, 7); };
        disc("rgb(70 40 25 / .45)", 1); disc(v > 0 ? "#23233a" : "#fbf7ec", 0); c.fillStyle = v > 0 ? "#565b7d" : "#fff"; c.fillRect(x - 2, y - 2, 2, 2);
        if (i === last) { c.fillStyle = "#e2574c"; c.fillRect(x, y, 2, 2); } });
    };
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    for (let i = 0; i < (still ? 40 : 14); i++) play();
    draw();
    if (still) return;
    let seen = false; const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; }); io.observe(cv);
    const id = setInterval(() => { if (!seen || document.hidden) return; if (moves > 74) { b = new Int8Array(81); turn = 1; last = -1; moves = 0; } play(); draw(); }, 620);
    return () => { clearInterval(id); io.disconnect(); };
  }, []);
  return <canvas ref={ref} width={S} height={H} style={{ imageRendering: "pixelated" }} role="img" aria-label="A 9 by 9 Go board playing out a game" />;
}
