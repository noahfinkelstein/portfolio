"use client";
/* The one clock the whole site runs on. Untouched, it is the real time in
   Providence; dragging the slider or pressing the light switch moves it, and
   the page's light or dark theme follows the sun. */

import { useSyncExternalStore } from "react";
import { isLight, minutesInProvidence } from "@/scene/sky";

export type Theme = "light" | "dark";
type Clock = { /** ms added to real time */ offset: number; live: boolean; theme: Theme; /** three suns */ chaos: boolean };
const KEY = "light";
let state: Clock = { offset: 0, live: true, theme: "light", chaos: false };
const subs = new Set<() => void>();
const now = () => Date.now() + state.offset;

function set(n: Omit<Clock, "chaos"> & { chaos?: boolean }) {
  const next: Clock = { chaos: false, ...n };
  const flip = document.documentElement.dataset.theme !== next.theme;
  state = next;
  if (flip) {
    document.documentElement.dataset.switching = "";
    document.documentElement.dataset.theme = next.theme;
    setTimeout(() => delete document.documentElement.dataset.switching, 500);
  }
  subs.forEach((f) => f());
}
const themeAt = (ms: number): Theme => (isLight(ms) ? "light" : "dark");
const save = (v: string | null) => { try { if (v) localStorage.setItem(KEY, v); else localStorage.removeItem(KEY); } catch {} };

export const time = now;
export function setMinutes(min: number) {
  const offset = (min - minutesInProvidence(Date.now())) * 60000;
  save(null);
  set({ offset, live: false, theme: themeAt(Date.now() + offset) });
}
export function goLive() { save(null); set({ offset: 0, live: true, theme: themeAt(Date.now()) }); }
/** Moves to a good-looking hour with the wanted light: shortly before sunset, or 9:30 pm. */
export function setTheme(theme: Theme) {
  save(theme);
  const base = Date.now(), m0 = minutesInProvidence(base);
  if (themeAt(base) === theme) return set({ offset: 0, live: true, theme });
  let min = 21 * 60 + 30;
  if (theme === "light") { min = 20 * 60 + 40; while (min > 720 && !isLight(base + (min + 40 - m0) * 60000)) min -= 5; }
  set({ offset: (min - m0) * 60000, live: false, theme });
}
/** From The Three-Body Problem. Any other change of time ends it. */
export function chaos(on: boolean) {
  if (!on) return goLive();
  const base = Date.now();
  set({ offset: (15 * 60 - minutesInProvidence(base)) * 60000, live: false, theme: "light", chaos: true });
}
let started = false;
export function startClock() {
  if (started) return;
  started = true;
  let saved: string | null = null;
  try { saved = localStorage.getItem(KEY); } catch {}
  if (saved === "light" || saved === "dark") setTheme(saved); else goLive();
  setInterval(() => { if (state.live) set({ ...state, theme: themeAt(Date.now()) }); }, 30000);
}
const SERVER: Clock = state;
export const useClock = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => state, () => SERVER);
