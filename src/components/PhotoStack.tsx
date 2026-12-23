"use client";
import { useEffect, useRef, useState } from "react";
import css from "./PhotoStack.module.css";
type Photo = { src: string; alt: string; caption: string };
/** A pile of prints. Click or swipe to send the top one to the back. Only the top few are loaded. */
export default function PhotoStack({ photos }: { photos: Photo[] }) {
  const [top, setTop] = useState(0), [gone, setGone] = useState(-1), n = photos.length, x = useRef(0), swiped = useRef(false);
  useEffect(() => { if (gone < 0) return; const id = setTimeout(() => setGone(-1), 420); return () => clearTimeout(id); }, [gone]);
  if (!n) return null;
  const at = top % n, next = () => { setGone(at); setTop(at + 1); };
  const show = Array.from({ length: Math.min(4, n) }, (_, k) => (at + k) % n); if (gone >= 0 && !show.includes(gone)) show.push(gone);
  return (
    <button className={css.stack} disabled={n < 2} aria-label={`${photos[at].alt}${n > 1 ? ". Show the next photo" : ""}`}
      onPointerDown={(e) => { x.current = e.clientX; swiped.current = false; }} onPointerUp={(e) => { if (n > 1 && Math.abs(e.clientX - x.current) > 40) { swiped.current = true; next(); } }} onClick={() => { if (!swiped.current) next(); swiped.current = false; }}>
      {show.map((i, k) => { const p = photos[i], away = i === gone, d = Math.min(k, 3); return (
        // eslint-disable-next-line @next/next/no-img-element
        <span key={p.src} className={css.print} data-away={away || undefined} data-caption={p.caption ? "" : undefined} style={{ zIndex: away ? 9 : 4 - k, transform: `translate(${d * 8}px, ${d * 7}px) rotate(${k ? (i % 2 ? 1 : -1) * (1.4 + k * 0.8) : -0.8}deg)` }}><img src={p.src} alt="" draggable={false} />{p.caption ? <span>{p.caption}</span> : null}</span>); })}
    </button>
  );
}
