"use client";
import { useEffect, useRef } from "react";
type Opts = { fps?: number; /** redraw even with reduced motion */ still?: number };
/** Runs draw(ctx, seconds, dt) while the canvas is on screen; one still frame when motion is reduced. */
export function usePixels(draw: (c: CanvasRenderingContext2D, t: number, dt: number, cv: HTMLCanvasElement) => void, { fps = 14, still = 3 }: Opts = {}) {
  const ref = useRef<HTMLCanvasElement>(null), fn = useRef(draw);
  fn.current = draw;
  useEffect(() => {
    const cv = ref.current, c = cv?.getContext("2d");
    if (!cv || !c) return;
    const quiet = matchMedia("(prefers-reduced-motion: reduce)");
    let seen = false, raf = 0, last = 0, t = 0;
    const tick = (n: number) => {
      raf = requestAnimationFrame(tick);
      if (!seen || n - last < 1000 / (quiet.matches ? 3 : fps)) return;
      const dt = Math.min(0.15, (n - last) / 1000); last = n;
      if (quiet.matches) return fn.current(c, still, 0, cv);
      t += dt; fn.current(c, t, dt, cv);
    };
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; }, { rootMargin: "80px" });
    io.observe(cv); raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); io.disconnect(); };
  }, [fps, still]);
  return ref;
}
export const blit = (c: CanvasRenderingContext2D, b: { d: Uint8ClampedArray; w: number; h: number }) => c.putImageData(new ImageData(b.d as Uint8ClampedArray<ArrayBuffer>, b.w, b.h), 0, 0);
