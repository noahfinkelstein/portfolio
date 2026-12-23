"use client";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { time } from "@/lib/clock";
import type { Link as L } from "@/lib/types";
import { footerStrip, type SceneState } from "@/scene/render";
import css from "./Footer.module.css";

export default function Footer({ email, links }: { email: string; links: L[] }) {
  const path = usePathname(), ref = useRef<HTMLCanvasElement>(null), [copied, setCopied] = useState(false);
  const off = path.startsWith("/studio");
  // The turkey follows your pointer along the bottom of the page.
  useEffect(() => {
    const cv = ref.current, c = cv?.getContext("2d");
    if (!cv || !c) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const s: SceneState = { figures: false, gobble: 0, turkeyX: 40, turkeyDir: 1, walking: false, peck: false };
    let goal = 130, seen = false, t = 0, last = 0, raf = 0, idle = 0;
    const move = (e: PointerEvent) => { goal = e.clientX / 3 - 10; };
    addEventListener("pointermove", move, { passive: true });
    const poke = () => { s.gobble = 0.9; };
    cv.addEventListener("click", poke);
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen && still) draw(); }); io.observe(cv);
    const draw = () => { const w = Math.ceil(cv.clientWidth / 3); if (cv.width !== w) cv.width = w; const b = footerStrip(w, 40, time(), t, s); c.putImageData(new ImageData(b.d as Uint8ClampedArray<ArrayBuffer>, w, 40), 0, 0); };
    const tick = (n: number) => {
      raf = requestAnimationFrame(tick);
      if (!seen || n - last < 70) return;
      const dt = Math.min(0.2, (n - last) / 1000); last = n; t += dt;
      const to = Math.max(2, Math.min(cv.width - 26, goal)), d = to - s.turkeyX;
      s.gobble = Math.max(0, s.gobble - dt); s.walking = Math.abs(d) > 3;
      if (s.walking) { s.turkeyDir = d > 0 ? 1 : -1; s.turkeyX += Math.sign(d) * Math.min(Math.abs(d), dt * 46); idle = 0; } else idle += dt;
      s.peck = idle > 1.4 && Math.floor(idle / 1.1) % 2 === 1;
      draw();
    };
    if (!still) raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); removeEventListener("pointermove", move); cv.removeEventListener("click", poke); io.disconnect(); };
  }, [off]);
  if (off) return null;
  return (
    <footer className={css.footer} data-print-hide>
      <div className={`wrap ${css.row}`}>
        <h2>Say hello</h2>
        <p className={css.mail}><a href={`mailto:${email}`}>{email}</a><button onClick={() => navigator.clipboard.writeText(email).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1500); })}>{copied ? "Copied" : "Copy"}</button></p>
        <ul role="list">{links.map((l) => <li key={l.href}><a href={l.href} target="_blank" rel="me noopener">{l.label}</a></li>)}<li><a href="/feed.xml">RSS</a></li></ul>
      </div>
      <canvas ref={ref} width={480} height={40} className={css.strip} aria-hidden="true" />
    </footer>
  );
}
