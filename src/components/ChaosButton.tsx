"use client";
import { chaos, useClock } from "@/lib/clock";
/** Three suns over Providence, after The Three-Body Problem. */
export default function ChaosButton() {
  const on = useClock().chaos;
  return <button className="btn" onClick={() => { chaos(!on); if (!on) scrollTo({ top: 0 }); }}>{on ? "End the chaotic era" : "Start a chaotic era"}</button>;
}
