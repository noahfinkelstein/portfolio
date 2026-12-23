"use client";
import { useRef, useState } from "react";
import { chaos, setMinutes, time, useClock } from "@/lib/clock";
import { blit, usePixels } from "@/lib/usePixels";
import { FIGURES, altAz, minutesInProvidence, moon, phaseName, STARS, sun } from "@/scene/sky";
import { room, ROOM_H, ROOM_W, SPOTS, type RoomState } from "@/scene/room";
import Darts from "./Darts";
import css from "./Room.module.css";
const TABS: [string, string][] = [["books", "Bookshelf"], ["films", "Films"], ["darts", "Darts"], ["telescope", "Telescope"], ["chess", "Chess set"], ["latin", "Latin"], ["trophies", "Trophies"], ["site", "Monitor"], ["lamp", "Lamp"]];
const SPINE = ["#a83a26", "#2f5d8a", "#e0a92e", "#3f6f4c", "#5b3f78", "#c9622f", "#26304f", "#8a3550", "#4d7f86", "#7a5a34"];
const hash = (s: string) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
const pretty = (n: string) => n.replace(/([a-z])([A-Z])/g, "$1 $2");

export default function Room({ books, films, languages, motto }: { books: { title: string; author: string }[]; films: string[]; languages: string; motto: string }) {
  useClock();
  const [tab, setTab] = useState("books"), [lamp, setLamp] = useState(true), [hover, setHover] = useState(""), [book, setBook] = useState(0), scroll = useRef<HTMLDivElement>(null);
  const live = useRef<Omit<RoomState, "ms" | "clock">>({ lamp, hot: "", darts: [] }); live.current.lamp = lamp; live.current.hot = hover;
  const ref = usePixels((c, t) => { const ms = time(), m = minutesInProvidence(ms), h = Math.floor(m / 60) % 12 || 12; blit(c, room({ ...live.current, ms, clock: `${h}:${String(m % 60).padStart(2, "0")}` }, t)); }, { fps: 12 });
  const go = (id: string) => {
    if (id === "lamp") setLamp((l) => !l);
    setTab(id); const [x, , w] = SPOTS[id], el = scroll.current; if (el && el.scrollWidth > el.clientWidth) el.scrollTo({ left: ((x + w / 2) / ROOM_W) * el.scrollWidth - el.clientWidth / 2, behavior: "smooth" });
  };
  const sky = () => { const now = time(), at = sun(now).alt < -8 ? now : now + (1290 - minutesInProvidence(now)) * 60000, up = Object.entries(STARS).filter(([, [ra, dec, m]]) => m < 0.9 && altAz(ra, dec, at).alt > 8).map(([n]) => pretty(n)), figs = FIGURES.filter((f) => f.lines.flat().every((n) => altAz(STARS[n][0], STARS[n][1], at).alt > 5)).map((f) => f.name), m = moon(at); return { up, figs, moon: m.alt > 0 ? `The ${phaseName(m)} is ${Math.round(m.alt)}° up.` : "The moon is down." }; };
  const b = books[book % Math.max(1, books.length)];
  const body: Record<string, () => React.ReactNode> = {
    books: () => <><ul className={css.shelf} role="list">{books.map((k, i) => { const h = hash(k.title), yellow = /springer/i.test(k.title); return <li key={k.title + i}><button aria-pressed={i === book} onClick={() => setBook(i)} style={{ background: yellow ? "#f7d038" : SPINE[h % SPINE.length], color: yellow || SPINE[h % SPINE.length] === "#e0a92e" ? "#1b1e33" : "#fff", height: `${12.5 + (h % 5) * 0.8}rem` }}><span>{k.title}</span></button></li>; })}</ul>
      {b ? <p className={css.big} role="status">{b.title}{b.author ? <span>by {b.author}</span> : null}{/three-body/i.test(b.title) ? <button className="btn" onClick={() => { chaos(true); scrollTo({ top: 0, behavior: "smooth" }); }}>Start a chaotic era</button> : null}</p> : null}</>,
    films: () => <div className={css.marquee}><p>Now showing</p><ul role="list">{films.map((f, i) => <li key={f} style={{ animationDelay: `${i * -1.1}s` }}>{f}</li>)}</ul></div>,
    darts: () => <Darts onDarts={(d) => { live.current.darts = d; }} />,
    telescope: () => { const s = sky(); return <><p className={css.big}>Up over Providence tonight</p><p>{s.moon} {s.up.length ? `The brightest stars out: ${s.up.join(", ")}.` : ""} {s.figs.length ? `You can find ${s.figs.join(", ")}.` : ""}</p><p>I do astrophotography, which is mostly standing in a field in the cold waiting for a cloud to move.</p></>; },
    chess: () => <><p className={css.big}>Losing since I was seven</p><p>I’ve been running tournaments since I was sixteen, and co-founded a league of 200+ players across 25+ Massachusetts high schools.</p><p><a className="btn" href="#chess">Play my robot</a></p></>,
    latin: () => <><p className={css.big}>{motto ? `${motto}.` : "Latin"}</p><p>I have the Massachusetts Seal of Biliteracy in Latin, which will come in handy if I’m ever hanging out with a group of Ancient Romans.{languages ? ` Languages, living and dead: ${languages}.` : ""}</p></>,
    trophies: () => <><p className={css.big}>Away from the desk</p><p>Hiking in New Hampshire, old films, and time with friends and family. The trophies stay up.</p></>,
    site: () => <><p className={css.big}>You are here</p><p>The monitor is showing the top of this page, right now, with the same sun and the same train. Drag the clock and watch it change.</p><p><button className="btn" onClick={() => setMinutes(sun(time()).alt > -2 ? 1290 : 960)}>{sun(time()).alt > -2 ? "Make it night" : "Make it day"}</button></p></>,
    lamp: () => <><p className={css.big}>{lamp ? "Lamp’s on" : "Lamp’s off"}</p><p>Try it with the window: the sky outside is the real one.</p></>,
  };
  return (
    <>
      <div className={css.scroll} ref={scroll}><div className={css.stage}>
        <canvas ref={ref} width={ROOM_W} height={ROOM_H} role="img" aria-label="Noah’s room in pixel art: a bed, a window with a telescope, a dartboard, a full bookshelf, a desk with a monitor and a chess set, and a dresser with trophies" />
        {TABS.map(([id, label]) => { const [x, y, w, h] = SPOTS[id]; return <button key={id} tabIndex={-1} aria-hidden="true" title={label} onClick={() => go(id)} onPointerEnter={() => setHover(id)} onPointerLeave={() => setHover("")} style={{ left: `${(x / ROOM_W) * 100}%`, top: `${(y / ROOM_H) * 100}%`, width: `${(w / ROOM_W) * 100}%`, height: `${(h / ROOM_H) * 100}%` }} />; })}
      </div></div>
      <div className={css.tabs}>{TABS.map(([id, label]) => <button key={id} aria-pressed={tab === id} onClick={() => go(id)} onFocus={() => setHover(id)} onBlur={() => setHover("")}>{label}</button>)}</div>
      <div className={css.body}>{body[tab]()}</div>
      <p className={css.note}>Drawn from my actual room. I left out the laundry.</p>
    </>
  );
}
