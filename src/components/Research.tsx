"use client";
import { useState } from "react";
import type { Project } from "@/lib/types";
import { Shot } from "./Projects";
import css from "./Research.module.css";

/** Two numbers per row, joined by a line. */
function Dots({ p, n }: { p: Project; n: number }) {
  const [at, setAt] = useState(-1), [A, B] = p.chartKeys, rows = p.chart.map((r) => ({ ...r, x: parseFloat(r.a), y: parseFloat(r.b) })).filter((r) => !isNaN(r.x) && !isNaN(r.y));
  return (
    <figure className={css.chart}>
      <div role="img" aria-label={rows.map((r) => `${r.label}: ${A} ${r.x}%, ${B} ${r.y}%`).join(". ")}>
        {rows.map((r, i) => <div key={r.label} className={css.row} data-on={at === i || undefined} onPointerEnter={() => setAt(i)} onPointerLeave={() => setAt(-1)}>
          <span>{r.label}</span>
          <div className={css.track}><u style={{ left: `${Math.min(r.x, r.y)}%`, width: `${Math.abs(r.x - r.y)}%` }} /><i data-k="b" style={{ left: `${r.y}%` }} /><i data-k="a" style={{ left: `${r.x}%` }} /></div>
          {at === i ? <em>{A} {r.x}, {B.toLowerCase()} {r.y}</em> : null}
        </div>)}
        <div className={css.axis} aria-hidden="true"><div>{[0, 50, 100].map((v) => <span key={v} style={{ left: `${v}%` }}>{v}%</span>)}</div></div>
      </div>
      <figcaption><b>Figure {n}.</b> Correct answers. <span><i data-k="a" />{A}</span> <span><i data-k="b" />{B}</span></figcaption>
    </figure>
  );
}
function Paper({ p }: { p: Project }) {
  const figs = p.gallery.filter((g) => g.src), chart = p.chart.length > 0 && p.chartKeys.length > 1, who = p.authors.split(",").map((a) => a.trim()).filter(Boolean);
  return (
    <article id={p.id} className={css.paper} data-wide={figs.length + (chart ? 1 : 0) > 1 || undefined}>
      <header>
        <h3>{p.title}</h3>
        {who.length ? <p className={css.who}>{who.map((a, i) => <span key={a}>{i ? ", " : ""}{/finkelstein/i.test(a) ? <b>{a}</b> : a}</span>)}</p> : null}
        <p className={css.where}>{[p.status, p.date].filter(Boolean).join(", ")}</p>
      </header>
      <div className={css.cols}>
        <div className={css.text}><h4>Abstract</h4>{(p.details || p.summary).split(/\n\s*\n/).map((t) => <p key={t}>{t}</p>)}{p.links.length ? <p className={css.links}>{p.links.map((l) => <a key={l.href} href={l.href} target="_blank" rel="noopener">{l.label}</a>)}</p> : null}</div>
        <div className={css.figs}>
          {chart ? <Dots p={p} n={1} /> : null}
          {figs.map((g, i) => <Shot key={g.src} g={g} n={i + 1 + (chart ? 1 : 0)} />)}
        </div>
      </div>
    </article>
  );
}
export default function Research({ projects }: { projects: Project[] }) {
  return <div className={css.list}>{projects.map((p) => <Paper key={p.id} p={p} />)}</div>;
}
