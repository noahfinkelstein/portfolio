"use client";
/* Me across the board. Eight real photos, cut out and jointed at the neck, one for each mood.
   Nothing in a face is redrawn: the head turns, nods and looks at the pointer. */
import { useEffect, useRef, useState } from "react";
import css from "./Me.module.css";
export const MOODS = ["smile", "calm", "happy", "grin", "laugh", "smirk", "worried", "talk"] as const;
export type Mood = (typeof MOODS)[number];
/** `beat` goes up each time I react, so the same mood twice in a row still moves. */
export default function Me({ mood, busy, beat }: { mood: Mood; busy: boolean; beat: number }) {
  const box = useRef<HTMLDivElement>(null), s = useRef({ busy, mood, nod: 0, joy: 0, sink: 0, x: 0, y: 0, tx: 0, ty: 0, lean: 0 });
  const [all, setAll] = useState(false), [show, setShow] = useState<Mood>(mood);
  s.current.busy = busy; s.current.mood = mood;
  // A word first, then the face I settle on.
  useEffect(() => {
    const q = s.current; q.nod = 1; q.joy = mood === "laugh" ? 1 : mood === "grin" ? 0.55 : 0; q.sink = mood === "worried" ? 1 : 0;
    if (!beat || busy || mood === "laugh" || mood === "worried") { setShow(mood); return; }
    setShow("talk"); const t = setTimeout(() => setShow(mood), 750); return () => clearTimeout(t);
  }, [mood, beat, busy]);
  useEffect(() => {
    const el = box.current!, io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setAll(true); io.disconnect(); } }, { rootMargin: "600px" }); io.observe(el); return () => io.disconnect();
  }, []);
  useEffect(() => {
    const el = box.current!; if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0, last = 0, t = 0, seen = false;
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; }); io.observe(el);
    const aim = (e: PointerEvent) => { const r = el.getBoundingClientRect(); s.current.tx = Math.max(-1, Math.min(1, (e.clientX - r.left - r.width / 2) / 420)); s.current.ty = Math.max(-1, Math.min(1, (e.clientY - r.top - r.height / 2) / 420)); };
    addEventListener("pointermove", aim, { passive: true });
    const tick = (n: number) => {
      raf = requestAnimationFrame(tick); const dt = Math.min(0.05, (n - last) / 1000); last = n; if (!seen) return; t += dt;
      const q = s.current, to = (a: number, b: number, k: number) => a + (b - a) * Math.min(1, dt * k);
      // Thinking: eyes on the board, drifting from one side of it to the other.
      q.x = to(q.x, q.busy ? -0.55 + Math.sin(t * 1.9) * 0.45 : q.tx, 4); q.y = to(q.y, q.busy ? 0.85 + Math.sin(t * 0.9) * 0.15 : q.ty, 4); q.lean = to(q.lean, q.busy ? 1 : 0, 3);
      q.nod = Math.max(0, q.nod - dt * 1.5); q.joy = Math.max(0, q.joy - dt * 0.55); q.sink = Math.max(0, q.sink - dt * 0.5);
      const breath = Math.sin(t * 1.55), nod = Math.sin(q.nod * Math.PI * 2) * q.nod * 6, hop = Math.abs(Math.sin(q.joy * 15)) * q.joy * 14, shake = Math.sin(q.sink * 20) * q.sink * 5;
      const rot = q.x * 3.6 + Math.sin(t * 0.63) * 1.1 + Math.sin(q.joy * 22) * q.joy * 5 + (q.mood === "smirk" ? -3 : q.mood === "worried" ? 2.5 : 0) * (q.busy ? 0.4 : 1), hx = q.x * 5.5 + Math.sin(t * 0.63) + shake, hy = q.y * 4 - breath * 1.1 + nod - hop + q.sink * 6;
      el.style.setProperty("--head", `translate(${hx}px, ${hy}px) rotate(${rot}deg)`);
      el.style.setProperty("--body", `translate(${q.x * 1.6}px, ${-hop * 0.75 + q.lean * 2}px) rotate(${q.x * 0.7}deg) scale(${1 + q.lean * 0.02}, ${1 + breath * 0.005 + q.lean * 0.02})`);
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); io.disconnect(); removeEventListener("pointermove", aim); };
  }, []);
  return (
    <div ref={box} className={css.me} role="img" aria-label="Noah, across the board">
      {/* eslint-disable @next/next/no-img-element */}
      {MOODS.filter((m) => all || m === "smile").map((m) => <div key={m} className={css.pose} data-on={m === show || undefined}><img data-body="" src={`/images/me/${m}-body.webp`} alt="" draggable={false} /><img data-head="" src={`/images/me/${m}-head.webp`} alt="" draggable={false} /></div>)}
    </div>
  );
}
