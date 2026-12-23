import Edit from "./Edit";
import css from "./Panel.module.css";
/** A pixel-cornered box with its heading in a bar along the top. `edit` names its tab in the studio. */
export default function Panel({ id, title, aside, edit, children }: { id: string; title: string; aside?: React.ReactNode; edit?: string; children: React.ReactNode }) {
  return (
    <section id={id} className={css.panel} aria-labelledby={`${id}-h`}>
      <div className={css.top}><h2 id={`${id}-h`}>{title}</h2><div className={css.aside}>{aside}{edit ? <Edit tab={edit} /> : null}</div></div>
      {children}
    </section>
  );
}
