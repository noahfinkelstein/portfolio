"use client";
/* Me across the board: two real photos, cut out and jointed at the neck. The
   head follows the pointer, nods when I speak and goes serious when I think. */
import { useEffect, useRef } from "react";
import css from "./Me.module.css";
const POSES = ["smile", "calm"] as const;
export default function Me({ busy, joy, say }: { busy: boolean; joy: number; say: string }) {
  const box = useRef<HTMLDivElement>(null), s = useRef({ busy, nod: 0, joy: 0, x: 0, y: 0, tx: 0, ty: 0, think: 0 });
  s.current.busy = busy;
  useEffect(() => { s.current.nod = 1; }, [say]);
  useEffect(() => { if (joy) s.current.joy = 1; }, [joy]);
  useEffect(() => {
    const el = box.current!; if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const heads = [...el.querySelectorAll<HTMLElement>("[data-head]")], bodies = [...el.querySelectorAll<HTMLElement>("[data-body]")];
    let raf = 0, last = 0, t = 0, seen = false;
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; }); io.observe(el);
    const look = (e: PointerEvent) => { const r = el.getBoundingClientRect(); s.current.tx = Math.max(-1, Math.min(1, (e.clientX - r.left - r.width / 2) / 420)); s.current.ty = Math.max(-1, Math.min(1, (e.clientY - r.top - r.height / 2) / 420)); };
    addEventListener("pointermove", look, { passive: true });
    const tick = (n: number) => {
      raf = requestAnimationFrame(tick); const dt = Math.min(0.05, (n - last) / 1000); last = n; if (!seen) return; t += dt;
      const q = s.current, to = (a: number, b: number, k: number) => a + (b - a) * Math.min(1, dt * k);
      q.x = to(q.x, q.busy ? -0.75 + Math.sin(t * 1.7) * 0.2 : q.tx, 4); q.y = to(q.y, q.busy ? 0.75 : q.ty, 4); q.think = to(q.think, q.busy ? 1 : 0, 6); q.nod = Math.max(0, q.nod - dt * 1.5); q.joy = Math.max(0, q.joy - dt * 0.7);
      const breath = Math.sin(t * 1.55), nod = Math.sin(q.nod * Math.PI * 2) * q.nod * 5, hop = Math.abs(Math.sin(q.joy * 14)) * q.joy * 12;
      const rot = q.x * 3.4 + Math.sin(t * 0.63) * 0.9 + Math.sin(q.joy * 22) * q.joy * 4, hx = q.x * 5 + Math.sin(t * 0.63) * 0.8, hy = q.y * 3.5 - breath * 1.1 + nod - hop;
      for (const h of heads) h.style.transform = `translate(${hx}px, ${hy}px) rotate(${rot}deg)`;
      for (const b of bodies) b.style.transform = `translate(${q.x * 1.6}px, ${-hop * 0.75}px) rotate(${q.x * 0.7}deg) scale(1, ${1 + breath * 0.005})`;
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); io.disconnect(); removeEventListener("pointermove", look); };
  }, []);
  return (
    <div ref={box} className={css.me} role="img" aria-label="Noah, looking at the board">
      {/* eslint-disable @next/next/no-img-element */}
      {POSES.map((p) => <div key={p} className={css.pose} data-on={(p === "calm") === busy || undefined}><img data-body="" src={`/images/me/${p}-body.webp`} alt="" draggable={false} /><img data-head="" src={`/images/me/${p}-head.webp`} alt="" draggable={false} /></div>)}
    </div>
  );
}
