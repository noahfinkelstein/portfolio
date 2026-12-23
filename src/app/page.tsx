import Link from "next/link";
import ChessGame from "@/components/ChessGame";
import Classes from "@/components/Classes";
import Backdrop from "@/components/Backdrop";
import Hero from "@/components/Hero";
import Icon from "@/components/Icon";
import Panel from "@/components/Panel";
import PhotoStack from "@/components/PhotoStack";
import PostList from "@/components/PostList";
import Projects from "@/components/Projects";
import Library from "@/components/Library";
import Research from "@/components/Research";
import SocialWall from "@/components/SocialWall";
import Skyline from "@/components/Skyline";
import { newFromX } from "@/lib/autox";
import { getCommits } from "@/lib/commits";
import { getPosts, getSite } from "@/lib/data";
import { iconsFor } from "@/lib/icons";
import { openLinks } from "@/lib/links";
import { mergePosts } from "@/lib/social";
import { formatDate, postTitle } from "@/lib/types";
import css from "./home.module.css";

export const revalidate = 3600;

export default async function Home() {
  const [s, posts, commits] = await Promise.all([getSite(), getPosts(), getCommits()]);
  const roles = s.experience.filter((r) => !r.hidden), all = await openLinks(s.projects.filter((p) => !p.hidden)), projects = all.filter((p) => !p.research), research = all.filter((p) => p.research), latest = posts[0];
  const icons = iconsFor([...new Set([...s.links.map((l) => l.label), ...all.flatMap((p) => p.stack), ...s.skills.flatMap((k) => k.items), ...roles.flatMap((r) => r.stack), "Gmail", "X", "LinkedIn", "Instagram"])]);
  const social = mergePosts(s.social, s.autoX ? await newFromX(s.links.find((l) => l.label === "X")?.href) : []);
  const github = s.links.find((l) => l.label === "GitHub")?.href;
  return (
    <>
      <Hero>
        <h1 className={css.name}>{s.name}</h1>
        <p className={css.tagline}>{s.tagline}</p>
        <p className={css.actions}><a className="btn primary" href={s.resume} target="_blank">Resume</a><a className={css.dl} href={s.resume} download aria-label="Download my resume as a PDF"><svg viewBox="0 0 12 12" width="18" height="18" fill="currentColor" shapeRendering="crispEdges" aria-hidden="true"><path d="M5 0h2v5h2v1H8v1H7v1H5V7H4V6H3V5h2zM0 9h2v1h8V9h2v3H0z" /></svg></a><a className="btn" href="#projects">See my projects</a></p>
        <ul className={css.socials} role="list">
          {s.links.map((l) => <li key={l.href}><a href={l.href} target="_blank" rel="me noopener" aria-label={l.label}>{icons[l.label] ? <Icon icon={icons[l.label]} size={22} /> : l.label}<span aria-hidden="true">{l.label === "Calendly" ? "Book a chat" : l.label}</span></a></li>)}
          <li><a href={`mailto:${s.email}`} aria-label="Email">{icons.Gmail ? <Icon icon={icons.Gmail} size={22} /> : "Email"}<span aria-hidden="true">Email</span></a></li>
        </ul>
        {latest ? <p className={css.latest}>Latest post, {formatDate(latest.date)}: <Link href={`/blog/${latest.slug}`}>{postTitle(latest)}</Link></p> : null}
      </Hero>
      <Backdrop />
      <div className="wrap">
        <Panel id="about" edit="about" title="About">
          <div className={css.about}><div className={css.words}>{s.about.map((p) => <p key={p}>{p}</p>)}</div><PhotoStack photos={s.photos} /></div>
        </Panel>
        <Panel id="experience" edit="experience" title="Experience" aside={<a href={s.resume} target="_blank">Resume</a>}>
          <ol className={css.roles} role="list">
            {roles.map((r) => (
              <li key={r.org + r.role} className={r.current ? css.now : undefined}>
                <span className={css.mark} aria-hidden="true" />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {r.logo ? <img src={r.logo} alt="" width={56} height={56} className={css.logo} /> : <span className={css.logo} aria-hidden="true">{r.org[0]}</span>}
                <div className={css.role}>
                  <p className={css.date}>{r.date}</p>
                  <h3>{r.href ? <a href={r.href} target="_blank" rel="noopener">{r.org}</a> : r.org}</h3>
                  <p className={css.job}>{r.role}{r.place ? <span>, {r.place}</span> : null}</p>
                  {r.summary ? <p>{r.summary}</p> : null}
                  {r.bullets.length ? <details><summary>What I did</summary><ul>{r.bullets.map((b) => <li key={b}>{b}</li>)}</ul>{r.stack.length ? <ul className="tags" role="list">{r.stack.map((x) => <li key={x}>{icons[x] ? <Icon icon={icons[x]} size={14} /> : null}{x}</li>)}</ul> : null}</details> : null}
                </div>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {r.image ? <img src={r.image} alt={r.imageAlt} className={css.shot} loading="lazy" /> : null}
              </li>
            ))}
          </ol>
        </Panel>
        <Panel id="projects" edit="projects" title="Projects" aside={github ? <a href={`${github}?tab=repositories`} target="_blank" rel="noopener">All repositories</a> : undefined}><Projects projects={projects} icons={icons} /></Panel>
        {research.length ? <Panel id="research" edit="projects" title="Research"><Research projects={research} /></Panel> : null}
        <Panel id="commits" title="Commit city" aside={github ? <a href={github} target="_blank" rel="noopener">GitHub</a> : undefined}><Skyline start={commits.start} days={commits.days} /></Panel>
        <Panel id="chess" edit="about" title="Play me at chess"><ChessGame line={s.chess.line} rating={s.chess.rating} /></Panel>
        <Panel id="education" edit="education" title="Brown">
          {s.education.map((e) => (
            // eslint-disable-next-line @next/next/no-img-element
            <div key={e.school} className={css.school}>{e.logo ? <img src={e.logo} alt="" width={56} height={56} className={css.logo} /> : null}<div><h3>{e.school}</h3><p>{e.degree}, {e.date}</p>{e.activities.length ? <p className={css.soft}>{e.activities.join(", ")}</p> : null}</div></div>
          ))}
          <Classes classes={s.classes} />
        </Panel>
        <Panel id="books" edit="room" title="Books and movies"><Library books={s.books} films={s.films} /></Panel>
        <Panel id="tools" edit="education" title="Tools">
          <dl className={css.tools}>{s.skills.map((k) => <div key={k.label}><dt>{k.label}</dt><dd><ul role="list" className={css.tiles}>{k.items.map((i) => <li key={i} style={{ "--c": icons[i] ? `#${icons[i].hex}` : "var(--accent)" } as React.CSSProperties}>{icons[i] ? <Icon icon={icons[i]} size={26} /> : <b aria-hidden="true">{i.replace(/[^A-Za-z]/g, "").slice(0, 3)}</b>}<span>{i}</span></li>)}</ul></dd></div>)}</dl>
        </Panel>
        {social.length ? <Panel id="social" edit="social" title="Posts" aside={<span className={css.pair}>{s.links.filter((l) => ["X", "LinkedIn", "Instagram"].includes(l.label)).map((l) => <a key={l.href} href={l.href} target="_blank" rel="me noopener">{l.label}</a>)}</span>}><SocialWall posts={social} icons={icons} /></Panel> : null}
        <Panel id="blog" edit="posts" title="Blog" aside={posts.length > 3 ? <Link href="/blog">All posts</Link> : undefined}><PostList posts={posts.slice(0, 3)} /></Panel>
      </div>
    </>
  );
}
