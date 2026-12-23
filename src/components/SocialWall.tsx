"use client";
import { useEffect, useRef, useState } from "react";
import type { Icon as I } from "@/lib/icons";
import { parseSocial, type Social } from "@/lib/social";
import { formatDate, type SocialPost } from "@/lib/types";
import Icon from "./Icon";
import css from "./SocialWall.module.css";

/** The real post in its own frame, loaded only when asked for. */
function Live({ s, p }: { s: Social; p: SocialPost }) {
  // LinkedIn never says how tall a post is, so short ones without a picture or a cut get a guess.
  const short = s.site === "LinkedIn" && !p.image && !p.text.includes("…") ? 235 + Math.ceil(p.text.length / 30) * 21 : 560;
  const ref = useRef<HTMLIFrameElement>(null), [h, setH] = useState(s.site === "X" ? 480 : s.site === "Instagram" ? 640 : short);
  const [src] = useState(() => (s.site === "X" ? `${s.embed}&theme=${document.documentElement.dataset.theme === "dark" ? "dark" : "light"}` : s.embed));
  useEffect(() => {
    // X tells us how tall its post is.
    const on = (e: MessageEvent) => {
      if (e.source !== ref.current?.contentWindow || e.origin !== "https://platform.twitter.com") return;
      const d = e.data?.["twttr.embed"]; if (d?.method === "twttr.private.resize" && d.params?.[0]?.height > 80) setH(Math.min(2400, Math.ceil(d.params[0].height)));
    };
    addEventListener("message", on); ref.current?.focus(); return () => removeEventListener("message", on);
  }, []);
  return <iframe ref={ref} src={src} title={`Post on ${s.site}`} style={{ height: h }} allow="fullscreen; picture-in-picture; encrypted-media" allowFullScreen />;
}
function Note({ p, s, i, icon }: { p: SocialPost; s: Social; i: number; icon?: I }) {
  const [live, setLive] = useState(false);
  return (
    <li className={css.note} style={{ order: i }} data-live={live || undefined}>
      <span className={css.pin} aria-hidden="true" />
      <p className={css.head}>{icon ? <Icon icon={icon} size={18} /> : null}<b>{s.site}</b><time dateTime={s.date}>{formatDate(s.date)}</time></p>
      {live ? <Live s={s} p={p} /> : (
        <>
          {p.text ? <p className={css.text}>{p.text}</p> : null}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {p.image ? <button className={css.pic} onClick={() => setLive(true)} aria-label={p.video ? `Play the video: ${p.alt}` : `Show the post: ${p.alt}`}><img src={p.image} alt="" loading="lazy" />{p.video ? <span /> : null}</button> : null}
        </>
      )}
      <p className={css.foot}>{live ? null : <button onClick={() => setLive(true)}>{p.video ? "Play video" : "Show the post"}</button>}<a href={p.url} target="_blank" rel="noopener">Open on {s.site}</a></p>
    </li>
  );
}
export default function SocialWall({ posts, icons }: { posts: SocialPost[]; icons: Record<string, I> }) {
  const [n, setN] = useState(6);
  const every = posts.flatMap((p) => { const s = p.hidden ? null : parseSocial(p.url); return s ? [{ p, s }] : []; });
  const all = every.slice(0, n);
  // Each post goes to the column that is shortest so far, by a rough guess at its height.
  const tall = [0, 0, 0], col = all.map(({ p }) => { const c = tall.indexOf(Math.min(...tall)); tall[c] += 130 + Math.ceil(p.text.length / 33) * 27 + (p.image ? 190 : 0); return c; });
  return <><div className={css.wall}>{[0, 1, 2].map((c) => <ul key={c} role="list" className={css.col}>{all.map((x, i) => (col[i] === c ? <Note key={x.p.url} {...x} i={i} icon={icons[x.s.site]} /> : null))}</ul>)}</div>{every.length > n ? <p className={css.more}><button className="btn" onClick={() => setN(n + 6)}>Show more</button></p> : null}</>;
}
