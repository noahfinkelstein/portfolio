"use client";
import { useEffect, useRef, useState } from "react";
import type { Project } from "@/lib/types";
import type { Icon as I } from "@/lib/icons";
import Icon from "./Icon";
import Reveal from "./Reveal";
import css from "./Projects.module.css";

export function Clip({ p, controls }: { p: Project; controls?: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = ref.current;
    if (!v || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) v.play().catch(() => {}); else v.pause(); }, { threshold: 0.35 });
    io.observe(v);
    return () => io.disconnect();
  }, []);
  if (p.video) return <video ref={ref} src={p.video} poster={p.image || undefined} muted loop playsInline preload="none" aria-label={p.imageAlt} controls={controls} />;
  // eslint-disable-next-line @next/next/no-img-element
  return p.image ? <img src={p.image} alt={p.imageAlt} loading="lazy" /> : <span className={css.blank} aria-hidden="true">{p.title[0]}</span>;
}
function Stack({ names, icons }: { names: string[]; icons: Record<string, I> }) {
  const have = names.filter((n, i) => icons[n] && names.findIndex((m) => icons[m]?.path === icons[n].path) === i);
  return have.length ? <ul className={css.stack} role="list">{have.map((n) => <li key={n} title={n}><Icon icon={icons[n]} /><span className="sr-only">{n}</span></li>)}</ul> : null;
}

/** Wipes between two renders of the same view. */
export function Shot({ g, n }: { g: Project["gallery"][number]; n?: number }) {
  const [at, setAt] = useState(50);
  return (
    <figure className={css.shot}>
      {/* eslint-disable @next/next/no-img-element */}
      <div style={{ "--at": `${at}%` } as React.CSSProperties}><img src={g.src} alt={g.alt} loading="lazy" />{g.before ? <><img src={g.before} alt="" loading="lazy" className={css.before} /><i aria-hidden="true" /><input type="range" min={0} max={100} value={at} onChange={(e) => setAt(+e.target.value)} aria-label={`Compare before and after: ${g.alt}`} /></> : null}</div>
      {g.caption || n ? <figcaption>{n ? <b>Figure {n}. </b> : null}{g.caption}</figcaption> : null}
    </figure>
  );
}
/** Tall phone screens sit in a row; everything else gets the full width. */
function Gallery({ shots }: { shots: Project["gallery"] }) {
  const [tall, setTall] = useState<Record<string, boolean>>({}), phone = (g: Project["gallery"][number]) => tall[g.src] ?? /\/app-/.test(g.src);
  const mark = (e: React.SyntheticEvent) => { const i = e.target as HTMLImageElement; if (i.tagName === "IMG" && i.naturalWidth) { const src = i.getAttribute("src")!; setTall((t) => (src in t ? t : { ...t, [src]: i.naturalHeight > i.naturalWidth * 1.4 })); } };
  const row = shots.filter(phone), wide = shots.filter((g) => !phone(g));
  return <div className={css.gallery} onLoadCapture={mark}>{row.length ? <div className={css.phones}>{row.map((g) => <Shot key={g.src} g={g} />)}</div> : null}{wide.map((g) => <Shot key={g.src} g={g} />)}</div>;
}
/** Smaller projects shown before the button. */
const FIRST = 8;
/** Column spans out of 12 that leave no gap in the last row. */
const spans = (n: number, per: number) => Array.from({ length: n }, (_, i) => { const r = n % per, w = 12 / per, left = n - i; if (!r || n < per) return w; if (r === 1) return per === 3 ? (left <= 4 ? 6 : w) : left <= 2 ? 6 : left <= 5 ? 4 : w; return left <= r ? 12 / r : w; });

export default function Projects({ projects, icons }: { projects: Project[]; icons: Record<string, I> }) {
  const [open, setOpen] = useState<Project | null>(null), [all, setAll] = useState(false);
  const dlg = useRef<HTMLDialogElement>(null);
  useEffect(() => { if (open) dlg.current?.showModal(); }, [open]);
  const main = projects.filter((p) => p.featured), more = projects.filter((p) => !p.featured), rest = all || more.length <= FIRST + 2 ? more : more.slice(0, FIRST), sp = [...spans(main.length, 3), ...spans(rest.length, 4)];
  return (
    <>
      <ul className={css.grid} role="list">
        {[...main, ...rest].map((p, i) => (
          <li key={p.id} className={css.card} data-small={!p.featured || undefined} style={{ "--span": sp[i] } as React.CSSProperties}>
            <div className={css.media}><Clip p={p} /><Reveal /></div>
            <div className={css.body}>
              <h3><button onClick={() => setOpen(p)}>{p.title}</button></h3>
              <p>{p.summary}</p>
              <div className={css.foot}><p className={css.meta}>{[p.date, p.status].filter(Boolean).join(", ")}</p><Stack names={p.stack} icons={icons} /></div>
            </div>
          </li>
        ))}
      </ul>
      {rest.length < more.length ? <p className={css.more}><button className="btn" onClick={() => setAll(true)}>Show {more.length - rest.length} more projects</button></p> : null}
      <dialog ref={dlg} className={css.dialog} aria-labelledby="project-title" onClose={() => setOpen(null)} onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}>
        {open ? (
          <div className={css.sheet}>
            <button className={css.close} onClick={() => dlg.current?.close()}>Close</button>
            <h2 id="project-title">{open.title}</h2>
            <p className={css.meta}>{[open.date, open.status].filter(Boolean).join(", ")}</p>
            <div className={css.big}><Clip p={open} /></div>
            {(open.details || open.summary).split(/\n\s*\n/).map((t) => <p key={t}>{t}</p>)}
            <Gallery shots={open.gallery.filter((g) => g.src)} />
            {open.stack.length ? <ul className="tags" role="list">{open.stack.map((s) => <li key={s}>{icons[s] ? <Icon icon={icons[s]} size={14} /> : null}{s}</li>)}</ul> : null}
            {open.links.length ? <p className={css.links}>{open.links.map((l) => <a key={l.href} className="btn" href={l.href} {...(l.href.startsWith("/#") ? { onClick: () => dlg.current?.close() } : { target: "_blank", rel: "noopener" })}>{l.label}</a>)}</p> : null}
          </div>
        ) : null}
      </dialog>
    </>
  );
}
