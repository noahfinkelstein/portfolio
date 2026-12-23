"use client";
import { useEffect, useRef, useState } from "react";
import { formatDate, KINDS, postTitle, type Post, type PostKind } from "@/lib/types";
import { call, upload } from "./api";
import css from "./studio.module.css";

type Draft = Omit<Post, "updated">;
const KEY = "studio-draft";
const fresh = (kind: PostKind): Draft => ({ slug: "", kind, title: "", date: "", summary: "", body: "", images: [], url: "", draft: true });
const keep = (d: Draft | null) => { try { if (d) localStorage.setItem(KEY, JSON.stringify(d)); else localStorage.removeItem(KEY); } catch {} };
const toLocal = (iso: string) => { const d = new Date(iso); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16); };

export default function Posts({ initial }: { initial: Post[] }) {
  const [posts, setPosts] = useState(initial), [d, setD] = useState<Draft | null>(null), [dirty, setDirty] = useState(false);
  const [msg, setMsg] = useState<{ t: string; bad?: boolean; href?: string } | null>(null), [busy, setBusy] = useState(false);
  const [html, setHtml] = useState<string | null>(null), [over, setOver] = useState(false), [found, setFound] = useState<Draft | null>(null);
  const area = useRef<HTMLTextAreaElement>(null), bodyRef = useRef("");
  useEffect(() => { try { const s = localStorage.getItem(KEY); if (s) setFound(JSON.parse(s)); } catch {} }, []);
  useEffect(() => { if (d && dirty) keep(d); bodyRef.current = d?.body ?? ""; }, [d, dirty]);
  useEffect(() => { if (!dirty) return; const h = (e: BeforeUnloadEvent) => e.preventDefault(); addEventListener("beforeunload", h); return () => removeEventListener("beforeunload", h); }, [dirty]);

  const edit = (p: Partial<Draft>) => { setD((x) => (x ? { ...x, ...p } : x)); setDirty(true); setMsg(null); };
  const open = (x: Draft) => { setD(x); setDirty(false); setMsg(null); setHtml(null); };
  const leave = () => { if (dirty && !confirm("Leave without saving? Your changes to this post will be lost.")) return; keep(null); setFound(null); setD(null); setDirty(false); setMsg(null); };
  const save = async (draft: boolean) => {
    if (!d) return;
    setBusy(true); setMsg(null);
    try {
      const { post } = await call<{ post: Post }>("/api/studio/posts", "PUT", { ...d, draft });
      setPosts((ps) => [post, ...ps.filter((p) => p.slug !== post.slug)].sort((a, b) => b.date.localeCompare(a.date)));
      setD(post); setDirty(false); keep(null); setFound(null);
      const later = Date.parse(post.date) > Date.now();
      setMsg(draft ? { t: "Draft saved. Only you can see it." } : later ? { t: `Scheduled. It appears within an hour of ${new Date(post.date).toLocaleString()}.` } : { t: "Published.", href: `/blog/${post.slug}` });
    } catch (e) { setMsg({ t: (e as Error).message, bad: true }); }
    setBusy(false);
  };
  const remove = async () => {
    if (!d?.slug || !confirm(`Delete “${postTitle(d)}”? This can’t be undone.`)) return;
    try { await call("/api/studio/posts", "DELETE", { slug: d.slug }); setPosts((p) => p.filter((x) => x.slug !== d.slug)); keep(null); setD(null); setDirty(false); } catch (e) { setMsg({ t: (e as Error).message, bad: true }); }
  };
  const insert = (text: string) => { const a = area.current, b = bodyRef.current, at = a?.selectionStart ?? b.length, end = a?.selectionEnd ?? at; const n = b.slice(0, at) + text + b.slice(end); bodyRef.current = n; edit({ body: n }); requestAnimationFrame(() => { a?.focus(); a?.setSelectionRange(at + text.length, at + text.length); }); };
  const wrapSel = (l: string, r = l) => { const a = area.current!; insert(l + (a.value.slice(a.selectionStart, a.selectionEnd) || "text") + r); };
  const line = (p: string) => { const a = area.current!, b = bodyRef.current, s = b.lastIndexOf("\n", a.selectionStart - 1) + 1; const n = b.slice(0, s) + p + b.slice(s); bodyRef.current = n; edit({ body: n }); a.focus(); };
  const addFiles = async (files: Iterable<File>) => {
    const pics = [...files].filter((f) => f.type.startsWith("image/") || /\.hei[cf]$/i.test(f.name));
    for (const [i, f] of pics.entries()) {
      setMsg({ t: `Uploading picture ${i + 1} of ${pics.length}` });
      try { const src = await upload(f); if (d?.kind === "photos") { setD((x) => x && { ...x, images: [...x.images, { src, alt: "" }] }); setDirty(true); } else insert(`\n\n![](${src})\n\n`); setMsg(null); }
      catch (e) { setMsg({ t: (e as Error).message, bad: true }); return; }
    }
  };
  const preview = async () => { if (html !== null) return setHtml(null); try { setHtml((await call<{ html: string }>("/api/studio/preview", "POST", { body: d!.body })).html); } catch (e) { setMsg({ t: (e as Error).message, bad: true }); } };

  if (!d) return (
    <div className={css.form}>
      <div className={css.new}><h2>Write something</h2><div>{KINDS.map((k) => <button key={k.id} className="btn" onClick={() => open(fresh(k.id))}>{k.label}</button>)}</div></div>
      {found ? <p className={css.found}>You left “{postTitle(found)}” unsaved. <button className={css.quiet} onClick={() => { open(found); setDirty(true); }}>Pick it up</button><button className={css.quiet} onClick={() => { keep(null); setFound(null); }}>Discard it</button></p> : null}
      {posts.length ? <ul className={css.posts} role="list">{posts.map((p) => <li key={p.slug}><button onClick={() => open(p)}>{postTitle(p)}</button><span>{p.draft ? "Draft" : Date.parse(p.date) > Date.now() ? "Scheduled" : formatDate(p.date)}</span></li>)}</ul> : <p>No posts yet. Your first one shows up on the home page as soon as you publish it.</p>}
    </div>
  );
  const live = Boolean(d.slug) && !d.draft, k = d.kind;
  const ready = k === "photos" ? d.images.length > 0 : k === "link" ? /^https?:\/\/\S+\.\S+/.test(d.url) : d.body.trim().length > 0;
  return (
    <div className={css.form} data-over={over || undefined} onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); setOver(false); addFiles(e.dataTransfer.files); }}>
      <button className={css.quiet} onClick={leave}>All posts</button>
      {k === "link" ? <label className={css.field}><span>Web address</span><input type="url" value={d.url} placeholder="https://" onChange={(e) => edit({ url: e.target.value })} /></label> : null}
      <label className={css.field}><span>Title{k === "note" || k === "photos" ? " (optional)" : ""}</span><input className={css.title} value={d.title} onChange={(e) => edit({ title: e.target.value })} /></label>
      {k === "photos" ? <div className={css.shots}>{d.images.map((im, i) => (
        // eslint-disable-next-line @next/next/no-img-element
        <div key={im.src}><img src={im.src} alt="" /><input value={im.alt} aria-label="What this picture shows" placeholder="What this picture shows" onChange={(e) => edit({ images: d.images.map((x, j) => (j === i ? { ...x, alt: e.target.value } : x)) })} /><button className={css.quiet} onClick={() => edit({ images: d.images.filter((_, j) => j !== i) })}>Remove</button></div>))}
        <label className={css.drop}>Drop pictures here, or choose them<input type="file" accept="image/*" multiple className="sr-only" onChange={(e) => { addFiles(e.target.files ?? []); e.target.value = ""; }} /></label></div> : null}
      <div className={css.field}>
        <label htmlFor="body">{k === "photos" ? "Caption (optional)" : k === "link" ? "Your take (optional)" : "Text"}</label>
        <div className={css.tools}>
          <button onClick={() => wrapSel("**")}>Bold</button><button onClick={() => wrapSel("*")}>Italic</button><button onClick={() => line("## ")}>Heading</button><button onClick={() => line("- ")}>List</button><button onClick={() => line("> ")}>Quote</button><button onClick={() => wrapSel("[", "](https://)")}>Link</button><button onClick={() => wrapSel("$")}>Math</button><button onClick={() => insert("\n```\n\n```\n")}>Code</button>
          {k !== "photos" ? <label>Picture<input type="file" accept="image/*" multiple className="sr-only" onChange={(e) => { addFiles(e.target.files ?? []); e.target.value = ""; }} /></label> : null}
          <button aria-pressed={html !== null} onClick={preview}>{html === null ? "Preview" : "Back to writing"}</button>
        </div>
        {html === null ? <textarea id="body" ref={area} rows={k === "article" ? 20 : 7} value={d.body} onChange={(e) => edit({ body: e.target.value })} onPaste={(e) => { if (e.clipboardData.files.length) { e.preventDefault(); addFiles(e.clipboardData.files); } }} /> : <div className={`prose ${css.preview}`} dangerouslySetInnerHTML={{ __html: html || "<p>Nothing to preview yet.</p>" }} />}
        <small>Drop or paste pictures anywhere. A YouTube link on its own line becomes a player.</small>
      </div>
      <details className={css.more}><summary>Summary and date</summary>
        <label className={css.field}><span>Summary (optional)</span><input value={d.summary} onChange={(e) => edit({ summary: e.target.value })} /><small>Shown in the list of posts. Left empty, the first lines are used.</small></label>
        <label className={css.field}><span>Date</span><input type="datetime-local" value={d.date ? toLocal(d.date) : ""} onChange={(e) => edit({ date: e.target.value ? new Date(e.target.value).toISOString() : "" })} /><small>Left empty, it’s the moment you publish. A future date schedules the post.</small></label>
      </details>
      <div className={css.save}>
        <span role="status">{msg ? <em className={msg.bad ? css.err : undefined}>{msg.t} {msg.href ? <a href={msg.href} target="_blank">See it</a> : null}</em> : dirty ? "Unsaved changes, kept in this browser." : live ? "This post is live." : ""}</span>
        {d.slug ? <button className={css.quiet} onClick={remove}>Delete</button> : null}
        <button className="btn" disabled={busy || (!live && !dirty)} onClick={() => save(true)}>{live ? "Unpublish" : "Save draft"}</button>
        <button className="btn primary" disabled={busy || !ready || (live && !dirty)} onClick={() => save(false)}>{live ? "Update" : "Publish"}</button>
      </div>
    </div>
  );
}
