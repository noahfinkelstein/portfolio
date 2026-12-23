import css from "./Panel.module.css";
/** A pixel-cornered box with its heading set into the top edge. */
export default function Panel({ id, title, aside, children }: { id: string; title: string; aside?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section id={id} className={css.panel} aria-labelledby={`${id}-h`}>
      <div className={css.top}><h2 id={`${id}-h`}>{title}</h2>{aside ? <div className={css.aside}>{aside}</div> : null}</div>
      {children}
    </section>
  );
}
