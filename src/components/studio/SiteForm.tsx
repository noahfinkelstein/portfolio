"use client";
import { useEffect, useId, useRef, useState } from "react";
import { parseSocial } from "@/lib/social";
import type { Site } from "@/lib/types";
import { call, upload } from "./api";
import css from "./studio.module.css";

type Val = string | boolean | string[] | Record<string, unknown> | Record<string, unknown>[];
type Field = { key: string; label: string; hint?: string; type: "text" | "long" | "lines" | "commas" | "check" | "image" | "pdf" | "list" | "group" | "social"; fields?: Field[]; name?: string; title?: (v: Record<string, unknown>) => string };
const f = (key: string, label: string, type: Field["type"] = "text", hint?: string): Field => ({ key, label, type, hint });
const LINKS: Field = { key: "links", label: "Links", type: "list", name: "link", fields: [f("label", "Label"), f("href", "Web address")], title: (v) => String(v.label) };

export type TabId = "about" | "experience" | "projects" | "education" | "room" | "social";
export const TABS: { id: TabId; label: string }[] = [{ id: "about", label: "About" }, { id: "experience", label: "Experience" }, { id: "projects", label: "Projects" }, { id: "education", label: "Education and tools" }, { id: "room", label: "Books and movies" }, { id: "social", label: "Social posts" }];
const FORMS: Record<TabId, Field[]> = {
  about: [f("name", "Name"), f("tagline", "One line under your name"), f("about", "About you", "long", "Leave a blank line between paragraphs."),
    { key: "photos", label: "Photos", type: "list", name: "photo", title: (v) => String(v.caption || v.alt), fields: [f("src", "Picture", "image"), f("alt", "What the picture shows", "text", "Read aloud to people who can’t see it."), f("caption", "Caption")] },
    f("resume", "Resume", "pdf", "What the Resume button opens."), f("email", "Email"), LINKS, { key: "chess", label: "Chess", type: "group", fields: [f("line", "What you say first"), f("user", "Your chess.com name", "text", "The board starts at your live rapid rating."), f("rating", "Rating to use if chess.com is down", "text", "From 400 to 2000.")] }, { key: "commands", label: "Terminal commands", type: "list", name: "command", title: (v) => [v.section, v.text].filter(Boolean).join(": "), fields: [f("section", "Section", "text", "top, about, experience, projects, research, awards, commits, chess, education, books, tools, social, blog or hello."), f("text", "Command", "text", "Shown beside the section’s title.")] }, f("motto", "Motto"), f("description", "Search description", "text", "What Google and link previews show.")],
  experience: [{ key: "experience", label: "Experience", type: "list", name: "role", title: (v) => [v.org, v.role].filter(Boolean).join(", "), fields: [f("role", "Your title"), f("org", "Organization"), f("href", "Their website"), f("date", "Dates", "text", "For example: Jun 2026 – now"), f("place", "Place"), f("logo", "Logo", "image"), f("summary", "One-line summary"), f("image", "Picture", "image", "Optional. Shown beside the role."), f("imageAlt", "What the picture shows"), f("bullets", "What you did", "lines", "One per line. Shown under “What I did”."), f("stack", "Tools used", "commas", "Separate with commas."), f("current", "I’m doing this now", "check"), f("hidden", "Hide from the site", "check")] },
    { key: "awards", label: "Awards", type: "list", name: "award", title: (v) => String(v.title), fields: [f("title", "Award"), f("by", "Given by"), f("date", "When"), f("note", "What for", "text", "Optional."), f("link", "Link", "text", "Optional.")] },
    { key: "press", label: "Press", type: "list", name: "press item", title: (v) => String(v.title), fields: [f("title", "Headline"), f("outlet", "Outlet"), f("date", "Date"), f("url", "Web address")] }],
  projects: [{ key: "projects", label: "Projects", type: "list", name: "project", title: (v) => String(v.title), fields: [f("title", "Name"), f("summary", "Short description", "text", "Shown on the card."), f("details", "Full story", "long", "Shown when someone opens the card."), f("date", "Date"), f("status", "Status", "text", "For example: Live, Open source, Work in progress"), f("stack", "Built with", "commas", "Separate with commas."), LINKS, f("image", "Picture", "image"), f("imageAlt", "What the picture shows"), f("video", "Video file address", "text", "Optional. A short MP4 that loops over the picture."), { key: "gallery", label: "More pictures", type: "list", name: "picture", title: (v) => String(v.caption || v.alt), fields: [f("src", "Picture", "image"), f("before", "Before picture", "image", "Optional. Adds a slider that wipes between the two."), f("alt", "What the picture shows"), f("caption", "Caption")] }, f("featured", "Show as a large card", "check", "Otherwise it gets a smaller card."), f("research", "Show under Research", "check", "Shows the short description, then the paper."), f("authors", "Authors", "text", "Research only. In order, separated by commas."), f("paper", "Paper", "pdf", "Research only. The PDF people can read."), f("internal", "Kept private", "text", "Research only. A note instead of a paper, for example: Kept internal at MGH."), f("hidden", "Hide from the site", "check")] }],
  social: [f("autoX", "Add my new X posts by themselves", "check", "Checks twice a day. Needs X_BEARER_TOKEN in Vercel; the README has the steps. To hide one, add its address below and tick Hide."), { key: "social", label: "Posts from X, LinkedIn and Instagram", type: "list", name: "post", title: (v) => { const s = parseSocial(String(v.url)); return `${s ? `${s.site}: ` : ""}${String(v.text).replace(/\s+/g, " ").slice(0, 60)}`; }, fields: [f("url", "Address of the post", "social", "On X, use Share, then Copy link. On LinkedIn, open the post’s menu and use Copy link to post. On Instagram, use Share, then Copy link."), f("text", "Words to show", "long", "Filled in for X posts. For the others, paste the part you want people to read."), f("image", "Picture", "image", "Optional."), f("alt", "What the picture shows"), f("video", "This post has a video", "check"), f("hidden", "Hide from the site", "check")] }],
  room: [{ key: "books", label: "Bookshelf", type: "list", name: "book", title: (v) => String(v.title), fields: [f("title", "Title"), f("author", "Author", "text", "Optional."), f("link", "Where to get it", "text", "A free edition or a shop.")] }, f("films", "Movies", "lines", "One per line.")],
  education: [{ key: "education", label: "Education", type: "list", name: "school", title: (v) => String(v.school), fields: [f("school", "School"), f("degree", "Degree"), f("date", "Dates"), f("logo", "Logo", "image"), f("activities", "Activities", "commas", "Separate with commas.")] },
    { key: "classes", label: "Classes", type: "list", name: "class", title: (v) => [v.code, v.name].filter(Boolean).join(" "), fields: [f("code", "Course code", "text", "For example: CSCI 0200"), f("name", "Class"), f("link", "Link", "text", "Its page on Courses@Brown, for example."), f("needs", "Builds on", "commas", "Course codes from this list. They light up when someone points at the class.")] },
    { key: "skills", label: "Tools", type: "list", name: "group", title: (v) => String(v.label), fields: [f("label", "Group"), f("items", "Tools", "commas", "Separate with commas.")] }],
};
const blank = (fs: Field[]): Record<string, unknown> => Object.fromEntries(fs.map((x) => [x.key, x.type === "check" ? false : ["lines", "commas", "list"].includes(x.type) ? [] : x.type === "group" ? blank(x.fields!) : ""]));

function Text({ field, value, onChange }: { field: Field; value: Val; onChange: (v: Val) => void }) {
  // Lists are edited as plain text, so a half-typed comma or line isn't eaten.
  const sep = field.key === "about" ? "\n\n" : field.type === "lines" ? "\n" : ", ";
  const [text, setText] = useState(Array.isArray(value) ? value.join(sep) : String(value));
  const id = useId();
  // Words that arrive from outside, such as a fetched post, replace what's shown.
  useEffect(() => { if (typeof value === "string") setText(value); }, [value]);
  const set = (t: string) => {
    setText(t);
    onChange(Array.isArray(value) ? t.split(field.key === "about" ? /\n\s*\n/ : field.type === "lines" ? "\n" : ",").map((x) => x.trim()).filter(Boolean) : t);
  };
  const big = field.type === "long" || field.type === "lines";
  return <div className={css.field}><label htmlFor={id}>{field.label}</label>{big ? <textarea id={id} rows={field.type === "long" ? 9 : 5} value={text} onChange={(e) => set(e.target.value)} /> : <input id={id} value={text} onChange={(e) => set(e.target.value)} />}{field.hint ? <small>{field.hint}</small> : null}</div>;
}
export function Picture({ label, value, onChange, pdf }: { pdf?: boolean; label: string; value: string; onChange: (v: string) => void }) {
  const [msg, setMsg] = useState("");
  // Typing goes on during an upload, so finish with the newest onChange, and not at all if this was closed.
  const cb = useRef(onChange), on = useRef(true); cb.current = onChange;
  useEffect(() => { on.current = true; return () => { on.current = false; }; }, []);
  // eslint-disable-next-line @next/next/no-img-element
  return <div className={css.field}><span>{label}</span><div className={css.pic}>{!value ? null : pdf ? <a href={value} target="_blank">Current file</a> : <img src={value} alt="" />}<label className={css.file}>{`${value ? "Replace" : "Choose"} ${pdf ? "PDF" : "picture"}`}<input type="file" accept={pdf ? "application/pdf" : "image/*"} className="sr-only" onChange={async (e) => { const x = e.target.files?.[0]; e.target.value = ""; if (!x) return; setMsg("Uploading"); try { const src = await upload(x); if (on.current) { cb.current(src); setMsg(""); } } catch (er) { setMsg((er as Error).message); } }} /></label>{value ? <button className={css.quiet} onClick={() => onChange("")}>Remove</button> : null}<span role="status">{msg}</span></div></div>;
}
function SocialUrl({ field, value, onChange }: { field: Field; value: Record<string, unknown>; onChange: (v: Record<string, unknown>) => void }) {
  const id = useId(), [msg, setMsg] = useState(""), now = useRef({ value, onChange }), on = useRef(true); now.current = { value, onChange };
  useEffect(() => { on.current = true; return () => { on.current = false; }; }, []);
  const set = async (url: string) => {
    onChange({ ...value, url }); const s = parseSocial(url);
    if (!url.trim()) return setMsg("");
    if (!s) return setMsg("That doesn’t look like the address of a single post on X, LinkedIn or Instagram.");
    if (s.site !== "X") return setMsg(`Found the post.${String(value.text).trim() ? "" : ` ${s.site} doesn’t share its words, so paste them below.`}`);
    if (String(value.text).trim()) return setMsg("Found the post.");
    setMsg("Getting the words");
    try { const { text } = await call<{ text: string }>("/api/studio/social", "POST", { url }); if (!on.current || now.current.value.url !== url) return; if (!String(now.current.value.text).trim()) now.current.onChange({ ...now.current.value, text, }); setMsg("Found the post."); }
    catch (e) { if (on.current) setMsg((e as Error).message); }
  };
  return <div className={css.field}><label htmlFor={id}>{field.label}</label><input id={id} type="url" value={String(value.url)} onChange={(e) => set(e.target.value)} /><small role="status">{msg || field.hint}</small></div>;
}
function List({ field, value, onChange }: { field: Field; value: Record<string, unknown>[]; onChange: (v: Val) => void }) {
  // Stable keys so open editors stay put when items move.
  const [keys, setKeys] = useState(() => value.map((_, i) => i)), [open, setOpen] = useState(-1);
  const apply = (v: Record<string, unknown>[], k: number[]) => { setKeys(k); onChange(v); };
  const move = (i: number, d: number) => { const v = [...value], k = [...keys]; [v[i], v[i + d]] = [v[i + d], v[i]]; [k[i], k[i + d]] = [k[i + d], k[i]]; apply(v, k); };
  return (
    <fieldset className={css.list}><legend>{field.label}</legend>
      <button className={css.add} onClick={() => { const n = Math.max(-1, ...keys) + 1; const item = blank(field.fields!); if (field.key === "projects") item.id = `p${Date.now().toString(36)}`; apply(field.key === "links" ? [...value, item] : [item, ...value], field.key === "links" ? [...keys, n] : [n, ...keys]); setOpen(n); }}>Add {field.name}</button>
      {value.map((item, i) => { const name = field.title!(item) || `New ${field.name}`; return (
        <div key={keys[i]} className={css.item}>
          <div className={css.head}>
            <button className={css.toggle} aria-expanded={open === keys[i]} onClick={() => setOpen(open === keys[i] ? -1 : keys[i])}>{name}{item.hidden ? <small>Hidden</small> : null}</button>
            <button disabled={i === 0} onClick={() => move(i, -1)} aria-label={`Move ${name} up`}>Up</button>
            <button disabled={i === value.length - 1} onClick={() => move(i, 1)} aria-label={`Move ${name} down`}>Down</button>
            <button onClick={() => { if (confirm(`Delete ${name}?`)) apply(value.filter((_, j) => j !== i), keys.filter((_, j) => j !== i)); }} aria-label={`Delete ${name}`}>Delete</button>
          </div>
          {open === keys[i] ? <div className={css.fields}><Fields fields={field.fields!} value={item} onChange={(v) => onChange(value.map((x, j) => (j === i ? v : x)))} /></div> : null}
        </div>); })}
    </fieldset>
  );
}
function Fields({ fields, value, onChange }: { fields: Field[]; value: Record<string, unknown>; onChange: (v: Record<string, unknown>) => void }) {
  return <>{fields.map((x) => {
    const v = value[x.key] as Val, set = (n: Val) => onChange({ ...value, [x.key]: n });
    if (x.type === "check") return <label key={x.key} className={css.check}><input type="checkbox" checked={Boolean(v)} onChange={(e) => set(e.target.checked)} /><span>{x.label}{x.hint ? <small>{x.hint}</small> : null}</span></label>;
    if (x.type === "image" || x.type === "pdf") return <Picture key={x.key} pdf={x.type === "pdf"} label={x.label} value={String(v)} onChange={set} />;
    if (x.type === "social") return <SocialUrl key={x.key} field={x} value={value} onChange={onChange} />;
    if (x.type === "group") return <fieldset key={x.key} className={css.list}><legend>{x.label}</legend><Fields fields={x.fields!} value={v as Record<string, unknown>} onChange={set} /></fieldset>;
    if (x.type === "list") return <List key={x.key} field={x} value={v as Record<string, unknown>[]} onChange={set} />;
    return <Text key={x.key} field={x} value={v} onChange={set} />;
  })}</>;
}
export default function SiteForm({ tab, site, onChange }: { tab: TabId; site: Site; onChange: (s: Site) => void }) {
  return <div key={tab} className={css.form}><Fields fields={FORMS[tab]} value={site as unknown as Record<string, unknown>} onChange={(v) => onChange(v as unknown as Site)} /></div>;
}
