/* One line about each paper, then the paper itself. */
import type { Project } from "@/lib/types";
import css from "./Research.module.css";
export default function Research({ projects }: { projects: Project[] }) {
  return (
    <ul className={css.list} role="list">
      {projects.map((p) => {
        const who = p.authors.split(",").map((a) => a.trim()).filter(Boolean), pdf = p.paper;
        // eslint-disable-next-line @next/next/no-img-element
        const page = p.image ? <img src={p.image} alt="" width={560} height={700} loading="lazy" /> : <span className={css.blank}><svg viewBox="0 0 12 14" width="46" shapeRendering="crispEdges" fill="currentColor"><path d="M3 0h6v1h1v5h2v8H0V6h2V1h1zM4 2v4h4V2zM5 8v3h2V8z" fillRule="evenodd" /></svg></span>;
        return (
          <li key={p.id} id={p.id} className={css.paper}>
            {pdf ? <a href={pdf} target="_blank" className={css.page} tabIndex={-1} aria-hidden="true">{page}</a> : <div className={css.page} data-shut="" aria-hidden="true">{page}</div>}
            <div className={css.text}>
              <h3>{p.title}</h3>
              {who.length > 1 || pdf ? <p className={css.who}>{who.map((a, i) => <span key={a}>{i ? ", " : ""}{/finkelstein/i.test(a) ? <b>{a}</b> : a}</span>)}</p> : null}
              <p className={css.where}>{[p.status, p.date].filter(Boolean).join(", ")}</p>
              <p>{p.summary}</p>
              <div className={css.links}>
                {pdf ? <a className="btn primary" href={pdf} target="_blank">Read the PDF</a> : null}
                {p.internal ? <p className={css.shut}><svg viewBox="0 0 10 12" width="13" shapeRendering="crispEdges" fill="currentColor" aria-hidden="true"><path d="M3 0h4v1h1v4h2v7H0V5h2V1h1zM4 2v3h2V2z" fillRule="evenodd" /></svg>{p.internal}</p> : null}
                {p.links.map((l) => <a key={l.href} href={l.href} target="_blank" rel="noopener">{l.label}</a>)}
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
