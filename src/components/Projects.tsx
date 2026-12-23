"use client";
import { useEffect, useRef, useState } from "react";
import type { Project } from "@/lib/types";
import type { Icon as I } from "@/lib/icons";
import Icon from "./Icon";
import Reveal from "./Reveal";
import Toy from "./Toys";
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
  if (p.video) return <video ref={ref} src={p.video} poster={p.image || undefined} muted loop playsInline preload="none" aria-label={p.imageAlt} controls={controls} />;
  // eslint-disable-next-line @next/next/no-img-element
  return p.image ? <img src={p.image} alt={p.imageAlt} loading="lazy" /> : <Toy id={p.id} />;
}
function Stack({ names, icons }: { names: string[]; icons: Record<string, I> }) {
  const have = names.filter((n, i) => icons[n] && names.findIndex((m) => icons[m]?.path === icons[n].path) === i);
  return have.length ? <ul className={css.stack} role="list">{have.map((n) => <li key={n} title={n}><Icon icon={icons[n]} /><span className="sr-only">{n}</span></li>)}</ul> : null;
}

export default function Projects({ projects, icons }: { projects: Project[]; icons: Record<string, I> }) {
  const [open, setOpen] = useState<Project | null>(null);
  const dlg = useRef<HTMLDialogElement>(null);
  useEffect(() => { if (open) dlg.current?.showModal(); }, [open]);
  const main = projects.filter((p) => p.featured), rest = projects.filter((p) => !p.featured);
  return (
    <>
      <ul className={css.grid} role="list">
        {[...main, ...rest].map((p) => (
          <li key={p.id} className={css.card} data-small={!p.featured || undefined}>
            <div className={css.media}><Clip p={p} /><Reveal /></div>
            <div className={css.body}>
              <h3><button onClick={() => setOpen(p)}>{p.title}</button></h3>
              <p>{p.summary}</p>
              <div className={css.foot}><p className={css.meta}>{[p.date, p.status].filter(Boolean).join(", ")}</p><Stack names={p.stack} icons={icons} /></div>
            </div>
          </li>
        ))}
      </ul>
      <dialog ref={dlg} className={css.dialog} aria-labelledby="project-title" onClose={() => setOpen(null)} onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}>
        {open ? (
          <div className={css.sheet}>
            <button className={css.close} onClick={() => dlg.current?.close()}>Close</button>
            <h2 id="project-title">{open.title}</h2>
            <p className={css.meta}>{[open.date, open.status].filter(Boolean).join(", ")}</p>
            <div className={css.big}><Clip p={open} /></div>
            <p>{open.details || open.summary}</p>
            {open.stack.length ? <ul className="tags" role="list">{open.stack.map((s) => <li key={s}>{icons[s] ? <Icon icon={icons[s]} size={14} /> : null}{s}</li>)}</ul> : null}
            {open.links.length ? <p className={css.links}>{open.links.map((l) => <a key={l.href} className="btn" href={l.href} target="_blank" rel="noopener">{l.label}</a>)}</p> : null}
          </div>
        ) : null}
      </dialog>
    </>
  );
}
