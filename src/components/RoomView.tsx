"use client";
import { minutesInProvidence, sun } from "@/scene/sky";
import { room, ROOM_H, ROOM_W } from "@/scene/room";
import { time } from "@/lib/clock";
import { blit, usePixels } from "@/lib/usePixels";
/** My room, with the real sky in the window. */
export default function RoomView() {
  const ref = usePixels((c, t) => { const ms = time(), m = minutesInProvidence(ms), h = Math.floor(m / 60) % 12 || 12; blit(c, room({ lamp: sun(ms).alt < 4, hot: "", darts: [], ms, clock: `${h}:${String(m % 60).padStart(2, "0")}` }, t)); }, { fps: 12 });
  return <canvas ref={ref} width={ROOM_W} height={ROOM_H} style={{ width: "100%", height: "auto", imageRendering: "pixelated", boxShadow: "0 0 0 3px var(--line)", marginBottom: "2.2rem" }} role="img" aria-label="Noah’s room in pixel art: a telescope at the window, a full bookshelf, and a desk with a chess set" />;
}
