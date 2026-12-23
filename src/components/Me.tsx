"use client";
/* Me across the board, drawn in pixels. One face that blinks, breathes, follows the pointer and reacts to the game. */
import { useEffect, useRef } from "react";
import { usePixels } from "@/lib/usePixels";
import css from "./Me.module.css";
export type Mood = "smile" | "calm" | "happy" | "grin" | "laugh" | "smirk" | "worried";
const HAIR = "#5d3a22", LIGHT = "#7d5232", SKIN = "#f0bd98", SHADE = "#e2a681", LIP = "#b5684f", TOP = "#6b1f24";
type State = { mood: Mood; busy: boolean; joy: number; talk: number; look: number };

function paint(c: CanvasRenderingContext2D, t: number, m: State) {
  const r = (x: number, y: number, w: number, h: number, f: string) => { c.fillStyle = f; c.fillRect(x, y, w, h); };
  const glad = m.joy > 0, low = m.mood === "worried" && !m.busy, hop = glad ? Math.round(Math.abs(Math.sin(t * 9)) * 2) : 0, y = 1 + (Math.sin(t * 1.8) > 0.6 ? 1 : 0) - hop + (low ? 1 : 0), look = m.busy ? Math.round(Math.sin(t * 3)) : m.look, blink = t % 4.2 < 0.14, shut = m.mood === "laugh" && glad;
  r(0, 0, 26, 28, "#8fb9cf"); r(0, 0, 26, 9, "#a9cfe0");
  r(3, 22 + y, 20, 8, TOP); r(5, 21 + y, 16, 2, "#7d272c"); r(10, 19 + y, 6, 4, "#d79f7c"); r(9, 21 + y, 2, 5, "#551619"); r(15, 21 + y, 2, 5, "#551619"); r(12, 23 + y, 2, 5, "#e9ddd0");
  r(7, 7 + y, 12, 12, SKIN); r(8, 19 + y, 10, 1, SHADE); r(6, 11 + y, 1, 3, SHADE); r(19, 11 + y, 1, 3, SHADE);
  r(6, 3 + y, 14, 5, HAIR); r(8, 2 + y, 10, 1, HAIR); r(5, 5 + y, 2, 6, HAIR); r(19, 5 + y, 2, 6, HAIR); r(7, 8 + y, 4, 2, HAIR); r(12, 8 + y, 5, 1, HAIR); r(9, 3 + y, 5, 1, LIGHT); r(14, 5 + y, 4, 1, LIGHT); r(8, 6 + y, 3, 1, LIGHT);
  for (const x of [9, 15]) {
    const lift = glad || (m.mood === "smirk" && x === 15) ? 1 : 0;
    if (low) { r(x - 1, 10 + y, 3, 1, "#4a2d1a"); r(x === 9 ? 10 : 14, 9 + y, 1, 1, "#4a2d1a"); } else r(x - 1, 10 + y - lift, 3, 1, "#4a2d1a");
    if (blink || shut) r(x - 1, (shut ? 13 : 12) + y, 3, 1, shut ? "#4a2d1a" : "#c98f6c"); else { r(x - 1, 12 + y, 3, 2, "#ffffff"); r(x + look, 12 + y, 1, 2, "#33485a"); }
  }
  r(12, 13 + y, 2, 2, "#dd9f7b");
  const open = m.talk > 0 && Math.sin(t * 22) > -0.2;
  if (open) { r(11, 16 + y, 4, 2, "#7a2f2a"); r(11, 16 + y, 4, 1, "#ffffff"); }
  else if (m.mood === "laugh" && glad) { r(10, 15 + y, 6, 1, "#ffffff"); r(10, 16 + y, 6, 2, "#7a2f2a"); r(11, 18 + y, 4, 1, "#b5584c"); }
  else if (glad || m.mood === "grin") { r(10, 16 + y, 6, 2, "#ffffff"); r(10, 17 + y, 6, 1, "#b5584c"); }
  else if (m.busy || m.mood === "calm") r(12, 17 + y, 3, 1, LIP);
  else if (low) { r(11, 16 + y, 4, 1, LIP); r(10, 17 + y, 1, 1, LIP); r(15, 17 + y, 1, 1, LIP); r(19, 8 + y + Math.floor((t * 2) % 3), 1, 2, "#d9f1fb"); }
  else if (m.mood === "smirk") { r(11, 17 + y, 4, 1, LIP); r(15, 16 + y, 1, 1, LIP); }
  else { r(10, 16 + y, 1, 1, LIP); r(11, 17 + y, 5, 1, LIP); r(16, 16 + y, 1, 1, LIP); }
  // Hand on chin while I think.
  if (m.busy) { r(16, 18 + y, 4, 3, SKIN); r(17, 21 + y, 4, 7, TOP); }
}
/** `beat` goes up each time I react, so the same mood twice in a row still moves. */
export default function Me({ mood, busy, beat }: { mood: Mood; busy: boolean; beat: number }) {
  const s = useRef<State>({ mood, busy, joy: 0, talk: 0, look: 0 }); s.current.busy = busy; s.current.mood = mood;
  useEffect(() => { if (!beat) return; s.current.talk = busy ? 0.35 : 0.8; s.current.joy = mood === "laugh" ? 3 : mood === "grin" ? 1.2 : 0; }, [beat, busy, mood]);
  const ref = usePixels((c, t, dt) => { const m = s.current; m.joy = Math.max(0, m.joy - dt); m.talk = Math.max(0, m.talk - dt); paint(c, t, m); }, { fps: 12 });
  useEffect(() => {
    const aim = (e: PointerEvent) => { const b = ref.current?.getBoundingClientRect(); if (b) { const d = e.clientX - b.left - b.width / 2; s.current.look = Math.abs(d) < 60 ? 0 : Math.sign(d); } };
    addEventListener("pointermove", aim, { passive: true }); return () => removeEventListener("pointermove", aim);
  }, [ref]);
  return <canvas ref={ref} width={26} height={28} className={css.me} role="img" aria-label="A pixel drawing of Noah" />;
}
