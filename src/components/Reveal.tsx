"use client";
import { useEffect, useRef } from "react";
/** Covers its parent in blocks, then takes them away in random order the first time it is seen. */
export default function Reveal() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current!, c = cv.getContext("2d")!; if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const W = 16, H = 10, order = Array.from({ length: W * H }, (_, i) => i).sort(() => Math.random() - 0.5); let raf = 0, t0 = 0;
    if (cv.getBoundingClientRect().top < innerHeight * 0.9) return;
    c.fillStyle = getComputedStyle(cv).color; c.fillRect(0, 0, W, H);
    const tick = (n: number) => { t0 ||= n; const k = Math.min(order.length, ((n - t0) / 650) * order.length); for (let i = 0; i < k; i++) c.clearRect(order[i] % W, (order[i] / W) | 0, 1, 1); if (k < order.length) raf = requestAnimationFrame(tick); };
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); raf = requestAnimationFrame(tick); } }, { threshold: 0.3 }); io.observe(cv);
    return () => { io.disconnect(); cancelAnimationFrame(raf); };
  }, []);
  return <canvas ref={ref} width={16} height={10} aria-hidden="true" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", imageRendering: "pixelated", pointerEvents: "none", color: "var(--line)" }} />;
}
