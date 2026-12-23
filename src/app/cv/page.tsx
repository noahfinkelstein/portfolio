import type { Metadata } from "next";
import { getSite } from "@/lib/data";
import PrintButton from "@/components/PrintButton";
import css from "./cv.module.css";
export const revalidate = 3600;
export const metadata: Metadata = { title: "CV", description: "Noah Finkelstein’s CV: experience, education, projects and skills." };
export default async function CV() {
  const s = await getSite();
  return (
    <div className={`wrap page ${css.cv}`}>
      <header><h1>{s.name}</h1><p><a href={`mailto:${s.email}`}>{s.email}</a>{s.links.map((l) => <a key={l.href} href={l.href}>{l.href.replace(/^https:\/\/(www\.)?/, "")}</a>)}</p><PrintButton /></header>
      <section><h2>Education</h2>{s.education.map((e) => <div key={e.school} className={css.row}><p className={css.date}>{e.date}</p><div><h3>{e.school}</h3><p>{e.degree}. {e.note}</p>{e.coursework.length ? <p>Coursework: {e.coursework.join(", ")}.</p> : null}{e.activities.length ? <p>Activities: {e.activities.join(", ")}.</p> : null}</div></div>)}</section>
      <section><h2>Experience</h2>{s.experience.filter((r) => !r.hidden).map((r) => <div key={r.org + r.role} className={css.row}><p className={css.date}>{r.date}</p><div><h3>{r.role}, {r.org}</h3>{r.place ? <p className={css.soft}>{r.place}</p> : null}{r.bullets.length ? <ul>{r.bullets.map((b) => <li key={b}>{b}</li>)}</ul> : <p>{r.summary}</p>}</div></div>)}</section>
      <section><h2>Projects</h2>{s.projects.filter((p) => !p.hidden && p.featured).map((p) => <div key={p.id} className={css.row}><p className={css.date}>{p.date}</p><div><h3>{p.title}</h3><p>{p.summary}{p.stack.length ? ` ${p.stack.join(", ")}.` : ""}</p></div></div>)}</section>
      {s.press.length ? <section><h2>Press</h2>{s.press.map((p) => <div key={p.url} className={css.row}><p className={css.date}>{p.date}</p><div><h3><a href={p.url}>{p.title}</a></h3><p>{p.outlet}</p></div></div>)}</section> : null}
      <section><h2>Skills</h2>{s.skills.map((k) => <div key={k.label} className={css.row}><p className={css.date}>{k.label}</p><p>{k.items.join(", ")}</p></div>)}</section>
    </div>
  );
}
