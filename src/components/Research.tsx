"use client";
import { useState } from "react";
import type { Icon as I } from "@/lib/icons";
import type { Project } from "@/lib/types";
import Icon from "./Icon";
import { Clip } from "./Projects";
import css from "./Research.module.css";

/** Two numbers per row, joined by a line. */
function Dots({ p }: { p: Project }) {
  const [at, setAt] = useState(-1), [A, B] = p.chartKeys, rows = p.chart.map((r) => ({ ...r, x: parseFloat(r.a), y: parseFloat(r.b) })).filter((r) => !isNaN(r.x) && !isNaN(r.y));
  if (!rows.length) return null;
  return (
    <figure className={css.chart}>
      <figcaption><b>Correct answers, %</b><span><i data-k="a" />{A}</span><span><i data-k="b" />{B}</span></figcaption>
      <div role="img" aria-label={rows.map((r) => `${r.label}: ${A} ${r.x}%, ${B} ${r.y}%`).join(". ")}>
        {rows.map((r, i) => <div key={r.label} className={css.row} data-on={at === i || undefined} onPointerEnter={() => setAt(i)} onPointerLeave={() => setAt(-1)}>
          <span>{r.label}</span>
          <div className={css.track}><u style={{ left: `${Math.min(r.x, r.y)}%`, width: `${Math.abs(r.x - r.y)}%` }} /><i data-k="b" style={{ left: `${r.y}%` }} /><i data-k="a" style={{ left: `${r.x}%` }} /></div>
          <span className={css.nums}>{r.x === r.y ? "same" : `${r.x > r.y ? "+" : "−"}${Math.abs(r.x - r.y).toFixed(1)}`}{at === i ? <em>{A} {r.x}, {B.toLowerCase()} {r.y}</em> : null}</span>
        </div>)}
        <div className={css.axis} aria-hidden="true"><div>{[0, 50, 100].map((v) => <span key={v} style={{ left: `${v}%` }}>{v}</span>)}</div></div>
      </div>
    </figure>
  );
}
export default function Research({ projects, icons }: { projects: Project[]; icons: Record<string, I> }) {
  return (
    <div className={css.list}>
      {projects.map((p) => (
        <article key={p.id} id={p.id} className={css.item}>
          <div className={css.media}><Clip p={p} /></div>
          <div className={css.body}>
            <h3>{p.title}</h3>
            {p.date || p.status ? <p className={css.meta}>{[p.date, p.status].filter(Boolean).join(", ")}</p> : null}
            {(p.details || p.summary).split(/\n\s*\n/).map((t) => <p key={t}>{t}</p>)}
            {p.stack.length ? <ul className="tags" role="list">{p.stack.map((x) => <li key={x}>{icons[x] ? <Icon icon={icons[x]} size={14} /> : null}{x}</li>)}</ul> : null}
            {p.links.length ? <p className={css.links}>{p.links.map((l) => <a key={l.href} href={l.href} target="_blank" rel="noopener">{l.label}</a>)}</p> : null}
          </div>
          <Dots p={p} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {p.gallery.some((g) => g.src) ? <div className={css.shots}>{p.gallery.filter((g) => g.src).map((g) => <img key={g.src} src={g.src} alt={g.alt} loading="lazy" />)}</div> : null}
        </article>
      ))}
    </div>
  );
}
