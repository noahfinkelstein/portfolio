"use client";
/* Me across the board, drawn in pixels. It blinks, breathes, looks at your pointer, studies the
   board while it thinks and reacts to the game. The layers come from scripts/draw-me.py. */
import { useEffect, useRef } from "react";
import { usePixels } from "@/lib/usePixels";
import css from "./Me.module.css";
export type Mood = "smile" | "calm" | "happy" | "grin" | "laugh" | "smirk" | "worried";
const N = 128, W = 104, OX = 13, OY = 7;
const LAYERS = ["body", "back", "face", "hair", "e0", "eL", "eR", "eD", "eE", "eB", "eH", "eJ", "eS", "mcalm", "msmile", "mgrin", "mlaugh", "mtalk", "mworried"] as const;
type Layer = (typeof LAYERS)[number];
type State = { mood: Mood; busy: boolean; joy: number; talk: number; tx: number; ty: number; x: number; y: number; think: number; low: number; nod: number };

function paint(c: CanvasRenderingContext2D, head: CanvasRenderingContext2D, sheet: HTMLImageElement, t: number, dt: number, m: State) {
  const to = (a: number, b: number, k: number) => a + (b - a) * Math.min(1, dt * k), R = Math.round;
  m.joy = Math.max(0, m.joy - dt); m.talk = Math.max(0, m.talk - dt); m.nod = Math.max(0, m.nod - dt * 1.6);
  m.think = to(m.think, m.busy ? 1 : 0, 5); m.low = to(m.low, m.mood === "worried" && !m.busy ? 1 : 0, 5);
  m.x = to(m.x, m.busy ? Math.sin(t * 1.7) * 0.8 : m.tx, 5); m.y = to(m.y, m.busy ? 1 : m.ty, 5);
  const glad = m.joy > 0, laugh = glad && m.mood === "laugh", breath = Math.sin(t * 1.7), hop = laugh ? Math.abs(Math.sin(t * 9)) * 3 : 0;
  const put = (on: CanvasRenderingContext2D, l: Layer, x: number, y: number) => on.drawImage(sheet, LAYERS.indexOf(l) * N, 0, N, N, R(x), R(y), N, N);

  // The head is stacked first. Nearer parts slide further, so it seems to turn.
  const blink = t % 4.3 < 0.13 || t % 13.1 < 0.12;
  const eye: Layer = laugh ? "eJ" : blink ? "eB" : m.busy ? (Math.sin(t * 1.7) > 0 ? "eE" : "eD") : m.mood === "worried" ? "eS" : glad ? "eH" : m.x < -0.35 ? "eL" : m.x > 0.35 ? "eR" : "e0";
  const lips: Layer = m.talk > 0 && Math.sin(t * 21) > -0.1 ? "mtalk" : laugh ? "mlaugh" : glad || m.mood === "grin" ? "mgrin" : m.busy || m.mood === "calm" ? "mcalm" : m.mood === "worried" ? "mworried" : "msmile";
  head.clearRect(0, 0, N, N); put(head, "back", -m.x, 0); put(head, "face", 0, 0); put(head, lips, m.x * 1.4, m.y * 0.8); put(head, eye, m.x * 1.4, m.y * 0.8); put(head, "hair", m.x * 0.6, m.y * 0.6);

  c.clearRect(0, 0, W, W);
  put(c, "body", -OX, -OY + breath * 0.7 - hop * 0.6 + 1);
  // It leans from the neck: each band of rows moves a little further than the one below.
  const lean = m.x * 2.6 + Math.sin(t * 0.7) * 0.9 + (laugh ? Math.sin(t * 11) * 2 : 0), y = R(-OY + breath * 0.9 - hop + m.think * 2 + m.low * 2 + Math.sin(m.nod * Math.PI * 2) * m.nod * 3 + 1), pivot = 82;
  for (let row = 0; row < pivot + 6; row += 2) c.drawImage(head.canvas, 0, row, N, 2, -OX + R(lean * Math.max(0, (pivot - row) / pivot)), y + row, N, 2);
  if (m.low > 0.6) { const k = (t * 0.9) % 1.6; c.fillStyle = "#d9f1fb"; c.fillRect(79, R(26 + k * 9), 2, 3); c.fillRect(79, R(25 + k * 9), 1, 1); }
}
/** `beat` goes up each time I react, so the same mood twice in a row still moves. */
export default function Me({ mood, busy, beat }: { mood: Mood; busy: boolean; beat: number }) {
  const s = useRef<State>({ mood, busy, joy: 0, talk: 0, tx: 0, ty: 0, x: 0, y: 0, think: 0, low: 0, nod: 0 }), sheet = useRef<HTMLImageElement>(null), head = useRef<CanvasRenderingContext2D>(null);
  s.current.busy = busy; s.current.mood = mood;
  useEffect(() => { if (!beat) return; const m = s.current; m.talk = busy ? 0.3 : 0.8; m.nod = 1; m.joy = mood === "laugh" ? 2.6 : mood === "grin" || mood === "happy" ? 1.3 : 0; }, [beat, busy, mood]);
  useEffect(() => { const i = new Image(); i.onload = () => { sheet.current = i; }; i.src = "/images/me/sheet.png"; }, []);
  const ref = usePixels((c, t, dt) => {
    if (!sheet.current) return;
    if (!head.current) { const h = document.createElement("canvas"); h.width = h.height = N; head.current = h.getContext("2d"); }
    if (head.current) paint(c, head.current, sheet.current, t, dt, s.current);
  }, { fps: 20 });
  useEffect(() => {
    const aim = (e: PointerEvent) => { const b = ref.current?.getBoundingClientRect(); if (!b) return; const k = (v: number) => Math.max(-1, Math.min(1, v / 420)); s.current.tx = k(e.clientX - b.left - b.width / 2); s.current.ty = k(e.clientY - b.top - b.height / 2); };
    addEventListener("pointermove", aim, { passive: true }); return () => removeEventListener("pointermove", aim);
  }, [ref]);
  return <canvas ref={ref} width={W} height={W} className={css.me} role="img" aria-label="A pixel portrait of Noah, across the board" />;
}
