"use client";
import { useState } from "react";
import css from "./PhotoStack.module.css";
/** A pile of prints. Click to send the top one to the back. */
export default function PhotoStack({ photos }: { photos: { src: string; alt: string; caption: string }[] }) {
  const [top, setTop] = useState(0), n = photos.length;
  if (!n) return null;
  return (
    <div>
      <button className={css.stack} onClick={() => setTop((t) => (t + 1) % n)} disabled={n < 2} aria-label={`${photos[top % n].alt}${n > 1 ? ". Show the next photo" : ""}`}>
        {photos.map((p, i) => { const k = (i - (top % n) + n) % n; return (
          // eslint-disable-next-line @next/next/no-img-element
          <span key={p.src + i} className={css.print} data-back={k === n - 1 && n > 1 && top > 0 ? "" : undefined} style={{ zIndex: n - k, transform: `translate(${Math.min(k, 3) * 9}px, ${Math.min(k, 3) * 7}px) rotate(${k ? (i % 2 ? 1 : -1) * (2 + k) : -1.2}deg)` }}><img src={p.src} alt="" /><span>{p.caption}</span></span>); })}
      </button>
      {n > 1 ? <p className={css.hint}>Click for another.</p> : null}
    </div>
  );
}
