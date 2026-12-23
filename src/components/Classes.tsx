"use client";
/* Classes as a graph you can pull around: a small force layout, with an arrow
   from each class to the ones it leads to. Brown's gates open above it. */
import { useEffect, useMemo, useRef, useState } from "react";
import { time } from "@/lib/clock";
import { blit, usePixels } from "@/lib/usePixels";
import { gates } from "@/scene/render";
import css from "./Classes.module.css";
type N = { name: string; needs: string[]; x: number; y: number; vx: number; vy: number; d: number };
export default function Classes({ classes }: { classes: { name: string; needs: string[] }[] }) {
  const open = useRef(0);
  const gate = usePixels((c, _t, dt, cv) => { open.current = dt ? Math.min(1, open.current + dt * 0.42) : 0.85; const w = Math.max(200, Math.min(640, Math.ceil(cv.clientWidth / 2))); if (cv.width !== w) cv.width = w; const k = open.current; blit(c, gates(w, 96, time(), k * k * (3 - 2 * k) * 0.9)); }, { fps: 12 });
  const box = useRef<HTMLDivElement>(null), els = useRef<(HTMLButtonElement | null)[]>([]), lines = useRef<(SVGLineElement | null)[]>([]);
  const [hot, setHot] = useState("");
  const links = useMemo(() => classes.flatMap((c, i) => c.needs.flatMap((n) => { const j = classes.findIndex((x) => x.name === n); return j < 0 ? [] : [[j, i] as const]; })), [classes]);
  useEffect(() => {
    const el = box.current!; if (!matchMedia("(min-width: 700px)").matches) return;
    const depth = (n: string, k = 0): number => { const c = classes.find((x) => x.name === n); return !c || k > 9 ? 0 : Math.max(0, ...c.needs.filter((q) => classes.some((x) => x.name === q)).map((q) => 1 + depth(q, k + 1))); };
    const top = Math.max(1, ...classes.map((c) => depth(c.name)));
    let W = el.clientWidth, H = el.clientHeight, drag = -1, raf = 0, heat = 1, seen = true;
    const ns: N[] = classes.map((c, i) => { const d = depth(c.name); return { ...c, d, x: W * (0.09 + (0.83 * d) / top), y: H * (0.12 + ((i * 0.37) % 0.78)), vx: 0, vy: 0 }; });
    const size = els.current.map((e) => [e?.offsetWidth ?? 120, e?.offsetHeight ?? 40]);
    const step = () => {
      for (const n of ns) { n.vx += (W * (0.09 + (0.83 * n.d) / top) - n.x) * 0.03; n.vy += (H / 2 - n.y) * 0.004; }
      for (let i = 0; i < ns.length; i++) for (let j = i + 1; j < ns.length; j++) { const a = ns[i], b = ns[j], dx = b.x - a.x, dy = b.y - a.y, wx = (size[i][0] + size[j][0]) / 2 + 34, wy = (size[i][1] + size[j][1]) / 2 + 30, ox = wx - Math.abs(dx), oy = wy - Math.abs(dy); if (ox > 0 && oy > 0) { if (oy < ox) { const f = oy * 0.16 * (dy < 0 ? -1 : 1); a.vy -= f; b.vy += f; } else { const f = ox * 0.1 * (dx < 0 ? -1 : 1); a.vx -= f; b.vx += f; } } }
      for (const [a, b] of links) { const f = (ns[b].y - ns[a].y) * 0.006; ns[a].vy += f; ns[b].vy -= f; }
      ns.forEach((n, i) => { if (i !== drag) { n.x += n.vx; n.y += n.vy; } n.vx *= 0.78; n.vy *= 0.78; n.x = Math.max(size[i][0] / 2 + 4, Math.min(W - size[i][0] / 2 - 4, n.x)); n.y = Math.max(size[i][1] / 2 + 4, Math.min(H - size[i][1] / 2 - 4, n.y)); });
    };
    const paint = () => {
      ns.forEach((n, i) => { const e = els.current[i]; if (e) e.style.transform = `translate(${Math.round(n.x - size[i][0] / 2)}px, ${Math.round(n.y - size[i][1] / 2)}px)`; });
      links.forEach(([a, b], k) => { const l = lines.current[k]; if (!l) return; l.setAttribute("x1", `${ns[a].x + size[a][0] / 2}`); l.setAttribute("y1", `${ns[a].y}`); l.setAttribute("x2", `${ns[b].x - size[b][0] / 2 - 13}`); l.setAttribute("y2", `${ns[b].y}`); });
    };
    for (let i = 0; i < 260; i++) step(); paint(); el.dataset.live = "";
    const tick = () => { raf = requestAnimationFrame(tick); if (!seen || (heat < 0.02 && drag < 0)) return; heat *= 0.985; step(); paint(); };
    raf = requestAnimationFrame(tick);
    const at = (e: PointerEvent) => { const r = el.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    const down = (e: PointerEvent) => { drag = els.current.findIndex((b) => b === (e.target as Element).closest("button")); if (drag >= 0) { heat = 1; el.setPointerCapture(e.pointerId); } };
    const move = (e: PointerEvent) => { if (drag < 0) return; [ns[drag].x, ns[drag].y] = at(e); heat = 1; };
    const up = () => { drag = -1; heat = 1; };
    el.addEventListener("pointerdown", down); el.addEventListener("pointermove", move); el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up);
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; }); io.observe(el);
    const ro = new ResizeObserver(() => { W = el.clientWidth; H = el.clientHeight; heat = 1; }); ro.observe(el);
    return () => { cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); el.removeEventListener("pointerdown", down); el.removeEventListener("pointermove", move); el.removeEventListener("pointerup", up); el.removeEventListener("pointercancel", up); };
  }, [classes, links]);
  const near = (n: string) => !hot || hot === n || links.some(([a, b]) => (classes[a].name === hot && classes[b].name === n) || (classes[b].name === hot && classes[a].name === n));
  return (
    <>
      <canvas ref={gate} width={480} height={96} className={css.gates} role="img" aria-label="Brown’s Van Wickle Gates swinging open" />
      <p className={css.lead}>What builds on what. Pull them around.</p>
      <div ref={box} className={css.graph}>
        <svg aria-hidden="true"><defs><marker id="tip" viewBox="0 0 6 6" refX="1" refY="3" markerWidth="12" markerHeight="12" markerUnits="userSpaceOnUse" orient="auto"><path d="M0 0L6 3L0 6z" fill="context-stroke" /></marker></defs>{links.map(([a, b], i) => <line key={i} ref={(e) => { lines.current[i] = e; }} markerEnd="url(#tip)" data-dim={(hot && hot !== classes[a].name && hot !== classes[b].name) || undefined} data-hot={hot === classes[a].name || hot === classes[b].name || undefined} />)}</svg>
        {classes.map((c, i) => <button key={c.name} ref={(e) => { els.current[i] = e; }} data-dim={!near(c.name) || undefined} onPointerEnter={() => setHot(c.name)} onPointerLeave={() => setHot("")} onFocus={() => setHot(c.name)} onBlur={() => setHot("")}>{c.name}{c.needs.length ? <span className="sr-only">, builds on {c.needs.join(", ")}</span> : null}</button>)}
      </div>
    </>
  );
}
