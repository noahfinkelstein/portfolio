"use client";
import { useEffect, useRef, useState } from "react";
import { scramble, SIZE, unscramble } from "@/lib/knight";
import css from "./KnightCipher.module.css";
const S = 512, Q = S / 16;
const KNIGHT = ["....##......", "...####.....", "..######....", ".##.#####...", ".#########..", ".####.####..", "..##.#####..", "....######..", "...#######..", "..########..", "..########..", ".##########."];

export default function KnightCipher({ photo, alt }: { photo: string; alt: string }) {
  const ref = useRef<HTMLCanvasElement>(null), px = useRef<Uint8ClampedArray | null>(null), plain = useRef<Uint8ClampedArray | null>(null), run = useRef(0);
  const [key, setKey] = useState("1. e4"), [locked, setLocked] = useState(false), [busy, setBusy] = useState(false), [say, setSay] = useState("Pick a password and set the knight loose.");
  const paint = (d: Uint8ClampedArray) => { const t = document.createElement("canvas"); t.width = t.height = SIZE; t.getContext("2d")!.putImageData(new ImageData(d as Uint8ClampedArray<ArrayBuffer>, SIZE, SIZE), 0, 0); return t; };
  const load = async (src: string) => {
    cancelAnimationFrame(run.current); setBusy(false);
    const im = new Image(); im.src = src; try { await im.decode(); } catch { return setSay("That picture wouldn’t open. Try a JPG or PNG."); }
    const t = document.createElement("canvas"); t.width = t.height = SIZE; const c = t.getContext("2d", { willReadFrequently: true })!, m = Math.min(im.width, im.height);
    c.imageSmoothingQuality = "high"; c.drawImage(im, (im.width - m) / 2, (im.height - m) * 0.3, m, m, 0, 0, SIZE, SIZE); px.current = plain.current = c.getImageData(0, 0, SIZE, SIZE).data;
    const g = ref.current?.getContext("2d"); if (g) { g.imageSmoothingEnabled = false; g.drawImage(t, 0, 0, S, S); } setLocked(false);
  };
  useEffect(() => { load(photo); return () => cancelAnimationFrame(run.current); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [photo]);
  const go = (lock: boolean) => {
    const g = ref.current?.getContext("2d"); if (!px.current || !g || busy) return;
    const out = (lock ? scramble : unscramble)(px.current, key), a = paint(px.current), b = paint(out.px), w = out.walk, ok = !lock && out.px.every((v, i) => v === plain.current![i]); if (lock || ok) px.current = out.px; setBusy(true); setSay(lock ? "Visiting all 256 squares, once each." : "Walking it back.");
    const done = () => { g.drawImage(b, 0, 0, S, S); setBusy(false); setLocked(!ok); setSay(lock ? "Scrambled. Now try a wrong password." : ok ? "That’s the one. Every pixel is back where it was." : "Wrong password, wrong tour, still noise. Try again."); };
    g.imageSmoothingEnabled = false; if (matchMedia("(prefers-reduced-motion: reduce)").matches) return done();
    let t0 = 0, n = 0; const at = (i: number) => [(w[i] % 16) * Q, ((w[i] / 16) | 0) * Q] as const;
    const tick = (t: number) => {
      t0 ||= t; const k = Math.min(256, ((t - t0) / 5200) * 256); n = Math.floor(k); g.drawImage(a, 0, 0, S, S);
      for (let i = 0; i < n; i++) { const [x, y] = at(i); g.drawImage(b, x / 2, y / 2, Q / 2, Q / 2, x, y, Q, Q); }
      g.strokeStyle = "#ffcf5c"; g.lineWidth = 4; g.beginPath(); for (let i = Math.max(0, n - 12); i < Math.min(256, n + 1); i++) { const [x, y] = at(i); g.lineTo(x + Q / 2, y + Q / 2); } g.stroke();
      const i = Math.min(255, n), [x, y] = at(i), f = Math.min(1, (k - n) * 1.6), [ox, oy] = at(Math.max(0, i - 1)), X = Math.round(ox + (x - ox) * f) - 8, Y = Math.round(oy + (y - oy) * f - Math.sin(f * Math.PI) * 12) - 14;
      for (const [col, d] of [["#1b1e33", 4], ["#fff", 0]] as const) KNIGHT.forEach((r, j) => [...r].forEach((q, m) => { if (q !== "#") return; g.fillStyle = col; if (d) g.fillRect(X + m * 4 - 3, Y + j * 4 - 3, 10, 10); else g.fillRect(X + m * 4, Y + j * 4, 4, 4); }));
      if (k < 256) run.current = requestAnimationFrame(tick); else done();
    };
    run.current = requestAnimationFrame(tick);
  };
  return (
    <div className={css.wrap}>
      <canvas ref={ref} width={S} height={S} className={css.board} role="img" aria-label={locked ? "Coloured noise. The picture is scrambled." : alt} />
      <div className={css.side}>
        <p>A knight can visit every square of a chessboard exactly once, and there are more ways to do it than anyone could try. So a tour can be a key: your password picks one, and the picture gets shuffled along it.</p>
        <form onSubmit={(e) => { e.preventDefault(); go(!locked); }} className={css.form}>
          <label htmlFor="knight-key">Password</label><input id="knight-key" value={key} maxLength={64} onChange={(e) => setKey(e.target.value)} autoComplete="off" spellCheck={false} />
          <button className="btn primary" disabled={busy || !key}>{locked ? "Unscramble" : "Scramble"}</button>
        </form>
        <p role="status" className={css.say}>{say}</p>
        <label className={css.file}>Use your own picture<input type="file" accept="image/*" className="sr-only" disabled={busy} onChange={async (e) => { const f = e.target.files?.[0]; e.target.value = ""; if (!f) return; const u = URL.createObjectURL(f); await load(u); URL.revokeObjectURL(u); }} /></label>
        <p className={css.soft}>Your picture stays in this tab. This is a demonstration, so don’t trust it with real secrets.</p>
      </div>
    </div>
  );
}
