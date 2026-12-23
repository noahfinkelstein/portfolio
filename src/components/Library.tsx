"use client";
/* Favourites as covers, everything else as spines you can pull off the shelf. */
import { useState } from "react";
import { minutesInProvidence, sun } from "@/scene/sky";
import { room, ROOM_H, ROOM_W } from "@/scene/room";
import { chaos, time } from "@/lib/clock";
import { blit, usePixels } from "@/lib/usePixels";
import type { Site } from "@/lib/types";
import css from "./Library.module.css";
type Book = Site["books"][number];
const INK = [["#a83a26", "#fff"], ["#2f5d8a", "#fff"], ["#e0a92e", "#1b1e33"], ["#35633f", "#fff"], ["#5b3f78", "#fff"], ["#b0531f", "#fff"], ["#26304f", "#fff"], ["#8a3550", "#fff"], ["#2d6970", "#fff"], ["#efe3c8", "#1b1e33"]];
const hash = (s: string) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
const paint = (b: Book, i: number) => { const [bg, fg] = /springer|graduate texts/i.test(b.title + b.author) ? ["#f7d038", "#1b1e33"] : INK[(hash(b.title) + i) % INK.length]; return { "--bg-book": bg, "--fg-book": fg } as React.CSSProperties; };
const where = (l: string) => (/gutenberg|axler\.net|huji\.ac\.il|archive\.org/.test(l) ? "Read it free" : /amazon\./.test(l) ? "Find it on Amazon" : "Look it up");
const Get = ({ b }: { b: Book }) => (b.link ? <a href={b.link} target="_blank" rel="noopener" aria-label={`${where(b.link)}: ${b.title}`}>{where(b.link)}</a> : null);

function Shelf({ name, books }: { name: string; books: Book[] }) {
  const [at, setAt] = useState(-1), b = books[at];
  return (
    <section className={css.case} aria-label={name}>
      <h3>{name}</h3>
      <ul role="list" className={css.shelf}>{books.map((k, i) => { const h = hash(k.title); return <li key={k.title + i}><button aria-pressed={i === at} onClick={() => setAt(i === at ? -1 : i)} style={{ ...paint(k, i), height: `${11.6 + (h % 5) * 0.55}rem` }}><span>{k.title}</span></button></li>; })}</ul>
      <div role="status">{b ? <div className={css.pulled} key={b.title}><p><b>{b.title}</b>{b.author ? ` by ${b.author}` : ""}</p><p>{b.summary}</p><p><Get b={b} /></p></div> : null}</div>
    </section>
  );
}
export default function Library({ books, films }: { books: Book[]; films: string[] }) {
  const ref = usePixels((c, t) => { const ms = time(), m = minutesInProvidence(ms), h = Math.floor(m / 60) % 12 || 12; blit(c, room({ lamp: sun(ms).alt < 4, hot: "", darts: [], ms, clock: `${h}:${String(m % 60).padStart(2, "0")}` }, t)); }, { fps: 12 });
  const shelves = [...new Set(books.map((b) => b.shelf || "More"))], [first, ...rest] = shelves;
  return (
    <>
      <canvas ref={ref} width={ROOM_W} height={ROOM_H} className={css.room} role="img" aria-label="Noah’s room in pixel art: a telescope at the window, a full bookshelf, and a desk with a chess set" />
      <h3 className={css.first}>{first}</h3>
      <ul role="list" className={css.covers}>
        {books.filter((b) => (b.shelf || "More") === first).map((b, i) => (
          <li key={b.title + i}>
            <div className={css.cover} style={paint(b, i)} data-kind={hash(b.title) % 4} aria-hidden="true"><i /><span style={{ fontSize: `${Math.min(0.8, 7.9 / Math.max(...b.title.split(/[\s–-]/).map((w) => w.length)))}rem` }}>{b.title}</span><small>{b.author}</small></div>
            <div className={css.text}><h4>{b.title}</h4><p className={css.by}>{b.author}</p><p>{b.summary}</p><p className={css.get}><Get b={b} />{/three-body/i.test(b.title) ? <button onClick={() => { chaos(true); scrollTo({ top: 0, behavior: "smooth" }); }}>Start a chaotic era</button> : null}</p></div>
          </li>
        ))}
      </ul>
      {rest.map((n) => <Shelf key={n} name={n} books={books.filter((b) => (b.shelf || "More") === n)} />)}
      {films.length ? <section aria-label="Films" className={css.marquee}><h3>Films</h3><ul role="list">{films.map((f, i) => <li key={f} style={{ animationDelay: `${i * -1.1}s` }}>{f}</li>)}</ul></section> : null}
    </>
  );
}
