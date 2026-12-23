"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { parseSocial } from "@/lib/social";
import type { Post, Site } from "@/lib/types";
import { call } from "./api";
import Posts from "./Posts";
import SiteForm, { TABS, type TabId } from "./SiteForm";
import css from "./studio.module.css";

export default function Studio({ site, posts }: { site: Site; posts: Post[] }) {
  const [tab, setTab] = useState<"posts" | TabId>("posts");
  const [draft, setDraft] = useState(site), [saved, setSaved] = useState(site);
  const [note, setNote] = useState(""), [err, setErr] = useState(""), [busy, setBusy] = useState(false);
  const dirty = JSON.stringify(draft) !== JSON.stringify(saved);
  // The bookmark opens /studio?add=<post>&text=<selected words>.
  useEffect(() => {
    const q = new URLSearchParams(location.search), url = q.get("add"), want = TABS.find((t) => t.id === q.get("tab")); if (want) setTab(want.id); if (!url) return;
    history.replaceState(null, "", "/studio"); setTab("social"); const s = parseSocial(url);
    if (!s) return setErr("That page isn’t a single post. Open the post itself, then use the bookmark.");
    setDraft((d) => (d.social.some((p) => { const o = parseSocial(p.url); return o?.site === s.site && o.id === s.id; }) ? d : { ...d, social: [{ url: url.split("?")[0], text: (q.get("text") ?? "").slice(0, 1500), image: "", alt: "", video: false, hidden: false }, ...d.social] }));
  }, []);
  const [mark, setMark] = useState(""); useEffect(() => { setMark(`javascript:void open('${location.origin}/studio?add='+encodeURIComponent(location.href)+'&text='+encodeURIComponent(String(getSelection())))`); }, []);
  const save = async () => {
    setBusy(true); setErr("");
    try { await call("/api/studio/site", "PUT", draft); setSaved(draft); setNote("Published. It’s live on your site."); }
    catch (e) { setErr((e as Error).message); }
    setBusy(false);
  };
  return (
    <div className={`wrap ${css.studio}`}>
      <header className={css.bar}>
        <h1>Studio</h1>
        <nav aria-label="Studio">{[{ id: "posts" as const, label: "Posts" }, ...TABS].map((t) => <button key={t.id} aria-pressed={tab === t.id} onClick={() => { setTab(t.id); setNote(""); }}>{t.label}</button>)}</nav>
        <span className={css.end}><Link href="/" target="_blank">View site</Link><button onClick={async () => { await call("/api/studio/login", "DELETE"); location.reload(); }}>Sign out</button></span>
      </header>
      <div hidden={tab !== "posts"}><Posts initial={posts} /></div>
      {tab === "social" && mark ? <p className={css.tip}>Drag <a className="btn" ref={(e) => { e?.setAttribute("href", mark); }} onClick={(e) => e.preventDefault()}>Add to my site</a> to your bookmarks bar. On any post of yours, select the words, click it, and the post is filled in here.</p> : null}
      {tab !== "posts" ? <SiteForm tab={tab} site={draft} onChange={(s) => { setDraft(s); setNote(""); }} /> : null}
      {tab !== "posts" || dirty ? (
        <div className={css.save} role="status">
          <span>{err ? <em className={css.err}>{err}</em> : dirty ? "You have unpublished site edits." : note || "Everything is published."}</span>
          {dirty ? <button className={css.quiet} onClick={() => { if (confirm("Throw away your unpublished site edits?")) setDraft(saved); }}>Discard</button> : null}
          <button className="btn primary" disabled={!dirty || busy} onClick={save}>{busy ? "Publishing" : "Publish changes"}</button>
        </div>
      ) : null}
    </div>
  );
}
