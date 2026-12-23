"use client";
import Link from "next/link";
import { useState } from "react";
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
