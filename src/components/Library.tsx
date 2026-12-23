/* One bookshelf and one stack of tapes, side by side. */
import type { Site } from "@/lib/types";
import css from "./Library.module.css";
const INK = [["#a83a26", "#fff"], ["#2f5d8a", "#fff"], ["#e0a92e", "#1b1e33"], ["#35633f", "#fff"], ["#5b3f78", "#fff"], ["#b0531f", "#fff"], ["#26304f", "#fff"], ["#8a3550", "#fff"], ["#2d6970", "#fff"], ["#efe3c8", "#1b1e33"]];
const hash = (s: string) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
export default function Library({ books, films }: { books: Site["books"]; films: string[] }) {
  return (
    <div className={css.pair}>
      <section aria-label="Books">
        <h3>Books</h3>
        <ul role="list" className={css.shelf}>{books.map((b, i) => { const [bg, fg] = INK[(hash(b.title) + i * 3) % INK.length], spine = <span>{b.title.replace(/: .*/, "")}</span>, style = { background: bg, color: fg, height: `${13 + (hash(b.title) % 5) * 0.55}rem` }, name = `${b.title}${b.author ? ` by ${b.author}` : ""}`;
          return <li key={b.title}>{b.link ? <a href={b.link} target="_blank" rel="noopener" title={name} aria-label={name} style={style}>{spine}</a> : <span className={css.plain} title={name} style={style}>{spine}</span>}</li>; })}</ul>
      </section>
      <section aria-label="Movies">
        <h3>Movies</h3>
        <ul role="list" className={css.tapes}>{films.map((f, i) => <li key={f} style={{ "--c": INK[(hash(f) + i) % INK.length][0] } as React.CSSProperties}><span>{f}</span></li>)}</ul>
      </section>
    </div>
  );
}
