"use client";
/* A year on GitHub as a city: one building a week, one lit window for each
   day with a commit. Buildings rise when they come into view. */
import { useEffect, useRef, useState } from "react";
import { useClock } from "@/lib/clock";
import { usePixels } from "@/lib/usePixels";
import css from "./Skyline.module.css";
export default function Skyline({ start, days }: { start: string; days: number[] }) {
  const { theme } = useClock(), dark = theme === "dark";
  const first = new Date(`${start}T12:00:00Z`).getUTCDay(), weeks: number[][] = [];
  days.forEach((n, i) => { const w = Math.floor((i + first) / 7); (weeks[w] ??= [0, 0, 0, 0, 0, 0, 0])[(i + first) % 7] = n; });
  const sums = weeks.map((w) => w.reduce((a, b) => a + b, 0)), max = Math.max(...sums, 1), total = days.reduce((a, b) => a + b, 0);
  const [hot, setHot] = useState(-1), grow = useRef(0), W = weeks.length * 9 + 10, H = 112, ground = 100;
  const best = days.indexOf(Math.max(...days)), nice = (d: number) => new Date(Date.parse(`${start}T12:00:00Z`) + d * 864e5).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
  const pan = useRef<HTMLDivElement>(null);
  useEffect(() => { const e = pan.current; if (e) e.scrollLeft = ((Math.floor((best + first) / 7) * 9) / W) * e.scrollWidth - e.clientWidth / 2; }, [best, first, W]);
  const ref = usePixels((c, t, dt) => {
    grow.current = dt ? Math.min(1.6, grow.current + dt * 0.7) : 1.6;
    const box = (col: string, x: number, y: number, w: number, h: number) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
    c.clearRect(0, 0, W, H);
    if (dark) for (let i = 0; i < 60; i++) box(Math.sin(t * 1.4 + i) > 0.4 ? "#dfe6ff" : "#5a68a8", ((i * 7919) % 997) * W / 997, ((i * 6101) % 499) * 66 / 499, 1, 1);
    for (let k = 0; k < 3; k++) { const x = ((k * 190 + t * (3 + k)) % (W + 60)) - 50; box(dark ? "#1c2555" : "#ffffff", x, 12 + k * 13, 30, 4); box(dark ? "#1c2555" : "#ffffff", x + 6, 9 + k * 13, 15, 4); }
    sums.forEach((s, i) => {
      const q = Math.min(1, Math.max(0, grow.current * 1.5 - (i / sums.length) * 1.2)), e = 1 - (1 - q) ** 3, h = Math.round((6 + (Math.log1p(s) / Math.log1p(max)) * 78 * (s ? 1 : 0)) * e), x = 5 + i * 9, y = ground - h;
      const pal = dark ? ["#2b3570", "#343f80", "#263064", "#3a3a78"] : ["#c0785f", "#a85540", "#cfa585", "#8f9db3"], col = hot === i ? (dark ? "#6472c4" : "#e08a4a") : pal[(i * 7) % 4];
      box(col, x, y, 8, h); box(dark ? "#1a2150" : "#00000026", x + 6, y, 2, h); box(dark ? "#5b68b8" : "#f3e3cf", x, y, 8, 1);
      if (s === max) { box(dark ? "#8390cc" : "#7a4a3c", x + 3, y - 8, 1, 8); if (t % 1.2 < 0.6) box("#ff6b5e", x + 3, y - 9, 1, 1); }
      const rows = Math.floor((h - 4) / 4); let win = 0;
      for (let r = 0; r < rows; r++) for (let k = 0; k < 2; k++) { const n = weeks[i][win++ % 7], on = n > 0 && (r * 5 + k * 3 + i) % 9 < 2 + Math.min(6, Math.log2(n + 1)); box(on ? (dark ? "#ffd684" : "#fff3c4") : dark ? "#1c2454" : "#5b3a3a55", x + 1 + k * 3, y + 3 + r * 4, 2, 2); }
    });
    box(dark ? "#3b4585" : "#8a9a6a", 0, ground, W, 12); box(dark ? "#5b68b8" : "#a8b884", 0, ground, W, 1);
    const car = (t * 22) % (W + 40) - 20; box("#e2574c", car, ground + 3, 10, 4); box(dark ? "#ffeeaa" : "#cfe6f2", car + 6, ground + 3, 3, 2); box("#1b1e33", car + 1, ground + 7, 2, 1); box("#1b1e33", car + 7, ground + 7, 2, 1);
    const bus = W - ((t * 13) % (W + 60)) + 10; box("#f2c94c", bus, ground + 6, 16, 5); for (let i = 0; i < 4; i++) box("#33405e", bus + 2 + i * 3, ground + 7, 2, 2);
  }, { fps: 20 });
  return (
    <div>
      <p className={css.lead}><strong>{total.toLocaleString("en-US")}</strong> contributions in the last year. Each building is a week, and taller means busier.</p>
      <div className={css.scroll} ref={pan}><canvas ref={ref} width={W} height={H} className={css.city} role="img" aria-label={`GitHub activity as a skyline: ${total.toLocaleString("en-US")} contributions in the last year. The busiest day was ${nice(best)}.`}
        onPointerMove={(e) => { const r = e.currentTarget.getBoundingClientRect(), i = Math.floor((((e.clientX - r.left) / r.width) * W - 5) / 9); setHot(i >= 0 && i < sums.length ? i : -1); }} onPointerLeave={() => setHot(-1)} /></div>
      <p className={css.note} aria-hidden="true">{hot >= 0 ? `Week of ${nice(hot * 7 - first)}: ${sums[hot].toLocaleString("en-US")}` : `Busiest day: ${nice(best)}, with ${days[best].toLocaleString("en-US")}`}</p>
    </div>
  );
}
