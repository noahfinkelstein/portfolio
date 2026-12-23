import Link from "next/link";
import Hero from "@/components/Hero";
import Panel from "@/components/Panel";
import PostList from "@/components/PostList";
import Projects from "@/components/Projects";
import { getPosts, getSite } from "@/lib/data";
import { formatDate, postTitle } from "@/lib/types";
import css from "./home.module.css";

export const revalidate = 3600;

export default async function Home() {
  const [s, posts] = await Promise.all([getSite(), getPosts()]);
  const roles = s.experience.filter((r) => !r.hidden), latest = posts[0];
  return (
    <>
      <Hero>
        <h1 className={css.name}>{s.name}</h1>
        <p className={css.tagline}>{s.tagline}</p>
        <p className={css.actions}>
          <a className="btn primary" href="#projects">See my projects</a>
          {s.links.map((l) => <a key={l.href} className="btn" href={l.href} target="_blank" rel="me noopener">{l.label}</a>)}
        </p>
        {latest ? <p className={css.latest}>Latest post, {formatDate(latest.date)}: <Link href={`/blog/${latest.slug}`}>{postTitle(latest)}</Link></p> : null}
      </Hero>
      <div className="wrap">
        <Panel id="about" title="About">
          <div className={css.about}>
            <div className={css.words}>{s.about.map((p) => <p key={p}>{p}</p>)}</div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <figure><img src={s.photo.src} alt={s.photo.alt} /><figcaption>{s.photo.caption}</figcaption></figure>
          </div>
        </Panel>
        <Panel id="experience" title="Experience" aside={<Link href="/cv">Printable CV</Link>}>
          <ol className={css.roles} role="list">
            {roles.map((r) => (
              <li key={r.org + r.role} className={r.current ? css.now : undefined}>
                <span className={css.mark} aria-hidden="true" />
                <p className={css.date}>{r.date}</p>
                <div className={css.role}>
                  <h3>{r.href ? <a href={r.href} target="_blank" rel="noopener">{r.org}</a> : r.org}</h3>
                  <p className={css.job}>{r.role}{r.place ? <span>, {r.place}</span> : null}</p>
                  <p>{r.summary}</p>
                  {r.bullets.length ? <details><summary>What I did</summary><ul>{r.bullets.map((b) => <li key={b}>{b}</li>)}</ul>{r.stack.length ? <ul className="tags" role="list">{r.stack.map((x) => <li key={x}>{x}</li>)}</ul> : null}</details> : null}
                </div>
              </li>
            ))}
          </ol>
        </Panel>
        <Panel id="projects" title="Projects" aside={<a href={`${s.links.find((l) => l.label === "GitHub")?.href ?? "https://github.com/noahfinkelstein"}?tab=repositories`} target="_blank" rel="noopener">All repositories</a>}>
          <Projects projects={s.projects.filter((p) => !p.hidden)} />
        </Panel>
        <Panel id="blog" title="Blog" aside={posts.length > 3 ? <Link href="/blog">All posts</Link> : undefined}>
          <PostList posts={posts.slice(0, 3)} />
        </Panel>
        <div className={css.pair}>
          <Panel id="education" title="Education">
            {s.education.map((e) => (
              <div key={e.school} className={css.school}><h3>{e.school}</h3><p>{e.degree}</p><p className={css.soft}>{e.date}</p>
                {e.activities.length ? <p>{e.activities.join(", ")}.</p> : null}</div>
            ))}
          </Panel>
          <Panel id="tools" title="Tools">
            <dl className={css.tools}>{s.skills.map((k) => <div key={k.label}><dt>{k.label}</dt><dd><ul className="tags" role="list">{k.items.map((i) => <li key={i}>{i}</li>)}</ul></dd></div>)}</dl>
          </Panel>
        </div>
      </div>
    </>
  );
}
