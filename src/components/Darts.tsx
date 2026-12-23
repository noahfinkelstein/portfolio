"use client";
import { useRef, useState } from "react";
import { usePixels } from "@/lib/usePixels";
import css from "./Room.module.css";
const RING = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5], S = 130, R = 50;
type D = { x: number; y: number };
export function scoreAt({ x, y }: D): [number, string] {
  const d = Math.hypot(x, y); if (d <= 0.05) return [50, "bullseye"]; if (d <= 0.11) return [25, "outer bull"]; if (d > 1) return [0, "miss"];
  const n = RING[Math.floor(((Math.atan2(x, -y) / (Math.PI * 2)) * 20 + 20.5) % 20)];
  return d > 0.92 ? [n * 2, `double ${n}`] : d > 0.54 && d < 0.63 ? [n * 3, `triple ${n}`] : [n, `${n}`];
}
export default function Darts({ onDarts }: { onDarts: (d: [number, number][]) => void }) {
  const [hits, setHits] = useState<D[]>([]), aim = useRef<D>({ x: 0, y: 0 }), at = useRef<D>({ x: 0, y: 0 }), live = useRef(hits); live.current = hits;
  const ref = usePixels((c, t) => {
    c.fillStyle = "#5f8494"; c.fillRect(0, 0, S, S); const m = S / 2;
    for (let j = -58; j <= 58; j++) for (let i = -58; i <= 58; i++) { const d = Math.hypot(i, j) / R; if (d > 1.14) continue; const seg = Math.floor(((Math.atan2(i, -j) / Math.PI) * 10 + 20.5) % 20) & 1, ring = d > 0.92 || (d > 0.54 && d < 0.63); c.fillStyle = d > 1 ? "#23242f" : d < 0.05 ? "#c8383a" : d < 0.11 ? "#3d8a55" : ring ? (seg ? "#3d8a55" : "#c8383a") : seg ? "#efe3c8" : "#22222a"; c.fillRect(m + i, m + j, 1, 1); }
    for (const h of live.current) { const x = Math.round(m + h.x * R), y = Math.round(m + h.y * R); c.fillStyle = "#e9ecf5"; for (let i = 0; i < 7; i++) c.fillRect(x + i, y - (i >> 1), 1, 1); c.fillStyle = "#ffcf5c"; c.fillRect(x + 7, y - 6, 4, 4); c.fillStyle = "#fff"; c.fillRect(x, y, 1, 1); }
    if (live.current.length < 3) { const w = 0.27; at.current = { x: aim.current.x + Math.sin(t * 2.9) * w * 0.8 + Math.sin(t * 5.3) * 0.08, y: aim.current.y + Math.cos(t * 2.2) * w + Math.sin(t * 4.1) * 0.07 }; const x = Math.round(m + at.current.x * R), y = Math.round(m + at.current.y * R); c.fillStyle = "#6ef5dc"; c.fillRect(x - 6, y, 4, 1); c.fillRect(x + 3, y, 4, 1); c.fillRect(x, y - 6, 1, 4); c.fillRect(x, y + 3, 1, 4); }
  }, { fps: 30 });
  const add = () => { const n = hits.length >= 3 ? [] : [...hits, { ...at.current }]; setHits(n); onDarts(n.map((d) => [d.x, d.y])); };
  const sum = hits.reduce((a, h) => a + scoreAt(h)[0], 0), last = hits.length ? scoreAt(hits[hits.length - 1]) : null;
  return (
    <div className={css.darts}>
      <canvas ref={ref} width={S} height={S} onPointerMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); aim.current = { x: ((e.clientX - r.left) / r.width - 0.5) * (S / R), y: ((e.clientY - r.top) / r.height - 0.5) * (S / R) }; }} onClick={add} aria-hidden="true" />
      <div><p className={css.big} role="status">{hits.length === 3 ? `${sum} with three darts` : last ? `${last[1][0].toUpperCase()}${last[1].slice(1)}. ${sum} so far` : "Three darts"}</p><p>Your hand isn’t quite steady. Throw when the sight drifts where you want it.</p><button className="btn primary" onClick={add}>{hits.length === 3 ? "Pull the darts" : "Throw"}</button></div>
    </div>
  );
}
