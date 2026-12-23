"use client";
import { useEffect, useRef, useState } from "react";
import type { Project } from "@/lib/types";
import GoBoard from "./GoBoard";
import css from "./Projects.module.css";

function Clip({ p, controls }: { p: Project; controls?: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = ref.current;
    if (!v || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) v.play().catch(() => {}); else v.pause(); }, { threshold: 0.35 });
    io.observe(v);
    return () => io.disconnect();
  }, []);
  if (p.id === "betago" && !p.image) return <GoBoard />;
  if (p.video) return <video ref={ref} src={p.video} poster={p.image || undefined} muted loop playsInline preload="none" aria-label={p.imageAlt} controls={controls} />;
  // eslint-disable-next-line @next/next/no-img-element
  return p.image ? <img src={p.image} alt={p.imageAlt} loading="lazy" /> : null;
}

export default function Projects({ projects }: { projects: Project[] }) {
  const [open, setOpen] = useState<Project | null>(null);
  const dlg = useRef<HTMLDialogElement>(null);
  useEffect(() => { if (open) dlg.current?.showModal(); }, [open]);
  const main = projects.filter((p) => p.featured), rest = projects.filter((p) => !p.featured);
  return (
    <>
      <ul className={css.grid} role="list">
        {main.map((p) => (
          <li key={p.id} className={css.card}>
            <div className={css.media}><Clip p={p} /></div>
            <div className={css.body}>
              <h3><button onClick={() => setOpen(p)}>{p.title}</button></h3>
              <p>{p.summary}</p>
              <p className={css.meta}>{[p.date, p.status].filter(Boolean).join(", ")}</p>
            </div>
          </li>
        ))}
      </ul>
      {rest.length ? (
        <ul className={css.rows} role="list">
          {rest.map((p) => (
            <li key={p.id}><h3><button onClick={() => setOpen(p)}>{p.title}</button></h3><p>{p.summary}</p><span className={css.meta}>{p.status}</span></li>
          ))}
        </ul>
      ) : null}
      <dialog ref={dlg} className={css.dialog} aria-labelledby="project-title" onClose={() => setOpen(null)} onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}>
        {open ? (
          <div className={css.sheet}>
            <button className={css.close} onClick={() => dlg.current?.close()}>Close</button>
            <h2 id="project-title">{open.title}</h2>
            <p className={css.meta}>{[open.date, open.status].filter(Boolean).join(", ")}</p>
            {open.image || open.id === "betago" ? <div className={css.big}><Clip p={open} /></div> : null}
            <p>{open.details || open.summary}</p>
            {open.stack.length ? <ul className="tags" role="list">{open.stack.map((s) => <li key={s}>{s}</li>)}</ul> : null}
            {open.links.length ? <p className={css.links}>{open.links.map((l) => <a key={l.href} className="btn" href={l.href} target="_blank" rel="noopener">{l.label}</a>)}</p> : null}
          </div>
        ) : null}
      </dialog>
    </>
  );
}
