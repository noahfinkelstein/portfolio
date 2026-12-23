"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { goLive, setMinutes, startClock, time, useClock } from "@/lib/clock";
import { BOOM_LENGTH, BOT_RANGE, frame, hotspots, prepare, SHOW_LENGTH, WORLD_W, type Prepared, type SceneState } from "@/scene/render";
import { minutesInProvidence, moon, phaseName, sun } from "@/scene/sky";
import css from "./Hero.module.css";

const FPS = 14;
type Label = { name: string; x: number; y: number };

const clockText = (ms: number) => new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", hour: "numeric", minute: "2-digit" }).format(ms);
function skyText(ms: number) {
  const s = sun(ms), m = moon(ms), up = (n: number) => `${Math.round(n)}° up`;
  if (s.alt > 6) return `The sun is ${up(s.alt)}.`;
  if (s.alt > -0.8) return s.az > 180 ? "The sun is on its way down." : "The sun just came up.";
  if (s.alt > -12) return s.az > 180 ? "The sun is down. Fires lit on the river." : "Not quite sunrise.";
  return m.alt > 0 ? `${phaseName(m)[0].toUpperCase()}${phaseName(m).slice(1)}, ${up(m.alt)}.` : "No moon. Good night for stars.";
}

export default function Hero({ children }: { children: React.ReactNode }) {
  const box = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null);
  const bird = useRef<HTMLButtonElement>(null), scope = useRef<HTMLButtonElement>(null), set = useRef<HTMLAnchorElement>(null);
  const clock = useClock();
  const [ms, setMs] = useState<number | null>(null);
  const [paused, setPaused] = useState(false);
  const [figures, setFigures] = useState(false);
  const [labels, setLabels] = useState<Label[]>([]);
  const [says, setSays] = useState("");
  const live = useRef({ chaos: false, paused: false, figures: false, dirty: true, scale: 3 });
  const st = useRef<SceneState & { target: number; wait: number }>({ figures: false, botX: 408, botDir: 1, rolling: false, look: 0, joy: 0, meteor: null, drones: null, boom: null, chaos: false, target: 408, wait: 2 });

  useEffect(() => {
    startClock();
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) setPaused(true);
    setMs(time());
    const id = setInterval(() => setMs(time()), 10000);
    return () => clearInterval(id);
  }, []);
  useEffect(() => { live.current.dirty = true; live.current.chaos = clock.chaos; setMs((m) => (m === null ? m : time())); }, [clock]);
  useEffect(() => { live.current.paused = paused; live.current.figures = figures; live.current.dirty = true; }, [paused, figures]);

  useEffect(() => {
    const el = box.current!, cv = canvas.current!, ctx = cv.getContext("2d");
    if (!ctx) return;
    const mouse = { x: 300 };
    const track = (e: PointerEvent) => { mouse.x = (e.clientX - el.getBoundingClientRect().left) / live.current.scale; };
    addEventListener("pointermove", track, { passive: true });
    let P: Prepared | null = null, raf = 0, last = 0, t = 0, seen = true, sized = "";
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; });
    io.observe(el);

    const think = (dt: number) => {
      const s = st.current;
      if (s.drones !== null && (s.drones += dt) > SHOW_LENGTH) s.drones = null;
      if (s.boom != null && (s.boom += dt) > BOOM_LENGTH) s.boom = null;
      // It watches the pointer.
      if (P) { const eye = s.botX - P.ox + 6; s.look += (Math.max(-1, Math.min(1, (mouse.x - eye) / 60)) - s.look) * Math.min(1, dt * 7); }
      if (s.joy > 0) s.joy = Math.max(0, s.joy - dt);
      else if (s.rolling) {
        s.botX += s.botDir * dt * 13;
        if ((s.target - s.botX) * s.botDir <= 0) { s.rolling = false; s.wait = 2 + Math.random() * 4; }
      } else if ((s.wait -= dt) <= 0) {
        s.rolling = true; s.target = BOT_RANGE[0] + Math.random() * (BOT_RANGE[1] - BOT_RANGE[0]); s.botDir = s.target > s.botX ? 1 : -1;
      }
      if (s.meteor) { s.meteor.k += dt * 1.3; if (s.meteor.k >= 1) s.meteor = null; }
      else if (P && Math.random() < dt / 26) s.meteor = { x: P.view.w * (0.4 + Math.random() * 0.5), y: 10 + Math.random() * 50, k: 0 };
    };

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const l = live.current;
      if (!seen || (now - last < 1000 / FPS && !l.dirty) || (l.paused && !l.dirty)) return;
      const dt = Math.min(0.2, (now - last) / 1000); last = now;
      const cw = el.clientWidth, ch = el.clientHeight, scale = cw < 720 ? 2 : Math.max(3, Math.ceil(cw / WORLD_W));
      const w = Math.min(WORLD_W, Math.ceil(cw / scale)), h = Math.max(200, Math.ceil(ch / scale)), foot = cw < 720 ? 62 : 0, key = `${w}x${h}`;
      const at = time();
      if (!P || l.dirty || key !== sized || Math.abs(at - P.ms) > 90000) {
        P = prepare({ w, h, foot }, at, P ?? undefined);
        if (key !== sized) { cv.width = w; cv.height = h; cv.style.width = `${w * scale}px`; cv.style.height = `${h * scale}px`; sized = key; }
        l.scale = scale; l.dirty = false;
        setLabels(l.figures ? P.lines.map((f) => { const xs = f.pts.flatMap((p) => [p[0], p[2]]), ys = f.pts.flatMap((p) => [p[1], p[3]]); return { name: f.name, x: (Math.min(...xs) + Math.max(...xs)) / 2 * scale, y: (Math.max(...ys) + 4) * scale }; }).filter((q) => q.x > 40 && q.x < cw - 40) : []);
      }
      if (!l.paused) { t += dt; think(dt); }
      const s = st.current; s.figures = l.figures; s.chaos = l.chaos;
      const b = frame(P, t, s);
      ctx.putImageData(new ImageData(b.d as Uint8ClampedArray<ArrayBuffer>, b.w, b.h), 0, 0);
      const spots = hotspots(P, s.botX);
      for (const [node, r] of [[bird.current, spots.bot], [scope.current, spots.telescope], [set.current, spots.chess]] as const) if (node) {
        node.style.transform = `translate(${Math.round(r.x * scale)}px, ${Math.round(r.y * scale)}px)`; node.style.width = `${r.w * scale}px`; node.style.height = `${r.h * scale}px`;
      }
    };
    raf = requestAnimationFrame(tick);
    const ro = new ResizeObserver(() => { live.current.dirty = true; });
    ro.observe(el);
    return () => { cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); removeEventListener("pointermove", track); };
  }, []);

  const beep = () => {
    st.current.joy = 1.2; st.current.rolling = false; st.current.wait = 2;
    setSays(["Beep.", "Hello! I’m a rook.", "Fancy a game?", "I roll, therefore I am.", "I only move in straight lines.", "Ad astra!"][Math.floor(Math.random() * 6)]);
  };
  useEffect(() => { if (!says) return; const id = setTimeout(() => setSays(""), 2000); return () => clearTimeout(id); }, [says]);
  const look = useCallback(() => {
    if (figures) return setFigures(false);
    if (sun(time()).alt > -10) setMinutes(21 * 60 + 30);
    setFigures(true);
  }, [figures]);
  const wish = (e: React.MouseEvent) => {
    const r = box.current!.getBoundingClientRect(), k = live.current.scale;
    if (e.clientY - r.top < r.height * 0.55) st.current.meteor = { x: (e.clientX - r.left) / k + 24, y: (e.clientY - r.top) / k - 10, k: 0 };
  };

  return (
    <section className={css.hero} ref={box} aria-label="Introduction">
      <canvas ref={canvas} className={css.canvas} onClick={wish} aria-hidden="true" />
      <p className="sr-only">Behind this text is a pixel-art view over downtown Providence from College Hill. The light matches the time of day there. Noah stands at a telescope beside a small robot shaped like a chess rook.</p>
      {labels.map((l) => <span key={l.name} className={css.label} style={{ left: l.x, top: l.y }}>{l.name}</span>)}
      <div className={`wrap ${css.copy}`}>{children}</div>
      <button ref={scope} className={css.spot} onClick={look} aria-pressed={figures} aria-label="Look through the telescope: show constellations"><span className={css.tip}>{figures ? "Hide constellations" : "What’s up tonight?"}</span></button>
      <button ref={bird} className={css.spot} onClick={beep} aria-label="Say hello to the robot">{says ? <span className={css.bubble} role="status">{says}</span> : null}</button>
      <a ref={set} href="#chess" className={css.spot} aria-label="Chess set: play Noah"><span className={css.tip}>Play me at chess</span></a>
      <div className={css.dock}>
        <div className={css.panel}>
          <div className={css.read} aria-live="off">
            <strong>{ms ? clockText(ms) : "\u00a0"}</strong>
            <span>{ms ? <>{clock.chaos ? "Chaotic era. Dehydrate!" : <>{clock.live ? "in Providence right now. " : ""}{skyText(ms)}</>}</> : null}</span>
          </div>
          <input type="range" min={0} max={1439} step={5} className={css.range} aria-label="Time of day in Providence" aria-valuetext={ms ? clockText(ms) : undefined}
            value={ms ? minutesInProvidence(ms) : 720} onChange={(e) => { setMinutes(Number(e.target.value)); setMs(time()); }} />
          <div className={css.tools}>
            {!clock.live ? <button className={css.mini} onClick={goLive}>Now</button> : null}
            <button className={css.mini} onClick={() => { setPaused(false); st.current.drones = 0; }}>Drones</button>
            <button className={css.mini} onClick={() => { setPaused(false); st.current.boom = 0; }}>Fireworks</button>
            <button className={css.mini} onClick={() => setPaused((p) => !p)}>{paused ? "Play" : "Pause"}</button>
          </div>
        </div>
      </div>
    </section>
  );
}
