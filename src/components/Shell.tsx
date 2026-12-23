"use client";
import { useRef, useState } from "react";
import { chaos } from "@/lib/clock";
import css from "./Shell.module.css";

export type Dirs = Record<string, { name: string; text?: string; href?: string }[]>;
type Line = { at?: string; text: string };
const slug = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f'’]/g, "").replace(/[^a-z0-9.]+/g, "-").replace(/^-|-$/g, "");
const HELP = "ls         look around\ncd NAME    go to a section\ncat NAME   read something\nopen NAME  open its link\npwd        where am I?\nchess      play me\nchaos      three suns\nclear      start over";

/** A small working shell. Folders are the page's sections; `cd` scrolls to them. */
export default function Shell({ dirs, about, resume, email }: { dirs: Dirs; about: string; resume: string; email: string }) {
  const [cwd, setCwd] = useState(""), [lines, setLines] = useState<Line[]>([{ text: "Type help, or try ls." }]), [v, setV] = useState("");
  const past = useRef<string[]>([]), at = useRef(0), out = useRef<HTMLDivElement>(null);
  const here = (d = cwd) => `~${d ? `/${d}` : ""}`;
  const visit = (id: string) => document.getElementById(id)?.scrollIntoView();
  const go = (href: string) => { if (href.startsWith("#")) visit(href.slice(1)); else window.open(href, "_blank", "noopener"); };
  /** A name on its own, or folder/name. */
  const find = (q: string) => {
    const p = q.replace(/^~?\//, "").split("/"), name = slug(p.pop() ?? ""), pool = p[0] ? dirs[p[0]] ?? [] : cwd ? dirs[cwd] : Object.values(dirs).flat();
    return pool.find((x) => slug(x.name) === name) ?? (name ? pool.find((x) => slug(x.name).startsWith(name)) : undefined);
  };
  const run = (raw: string): string | null => {
    const [cmd = "", ...rest] = raw.trim().split(/\s+/), arg = rest.join(" "), dir = arg.replace(/^~\/?|^\.\/|\/$/g, "");
    switch (cmd.toLowerCase()) {
      case "": return "";
      case "help": return HELP;
      case "pwd": return `/home/noah${cwd ? `/${cwd}` : ""}`;
      case "whoami": return "guest. Nice to meet you!";
      case "ls": { const d = dir || (arg ? "" : cwd); return d ? dirs[d] ? dirs[d].map((x) => slug(x.name)).join("  ") || "(nothing here yet)" : `ls: ${arg}: No such file or directory` : ["about.md", "resume.pdf", ...Object.keys(dirs).map((x) => `${x}/`)].join("  "); }
      case "cd": if (!dir || dir === "..") { setCwd(""); return ""; } if (dirs[dir]) { setCwd(dir); visit(dir); return ""; } return `cd: ${arg}: No such file or directory`;
      case "cat": case "less": case "open": {
        if (!arg) return `${cmd}: which file?`;
        if (/^about/.test(dir)) return about;
        if (/^resume/.test(dir)) { go(resume); return "Opening my resume."; }
        if (dirs[dir]) return `${cmd}: ${arg}: Is a directory`;
        const hit = find(arg); if (!hit) return `${cmd}: ${arg}: No such file or directory`;
        if (cmd !== "open") return hit.text || hit.name;
        if (!hit.href) return `${hit.name} has no public link.`; go(hit.href); return `Opening ${hit.name}.`;
      }
      case "chess": visit("chess"); return "Your move.";
      case "chaos": chaos(true); scrollTo({ top: 0 }); return "Dehydrate!";
      case "mail": location.href = `mailto:${email}`; return email;
      case "date": return new Date().toString();
      case "echo": return arg;
      case "sudo": return "guest is not in the sudoers file. This incident will be reported.";
      case "rm": return "rm: Permission denied. Nice try.";
      case "vim": case "vi": return "You’d never get out.";
      case "exit": scrollTo({ top: 0 }); return "logout";
      case "clear": return null;
      default: return `${cmd}: command not found. Try help.`;
    }
  };
  const submit = (e: React.FormEvent) => {
    e.preventDefault(); const was = here(), r = run(v); if (v.trim()) past.current.push(v); at.current = past.current.length; setV("");
    setLines((l) => (r === null ? [] : [...l, { at: was, text: v }, ...(r ? [{ text: r }] : [])].slice(-60)));
    requestAnimationFrame(() => { if (out.current) out.current.scrollTop = out.current.scrollHeight; });
  };
  const key = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowUp" || e.key === "ArrowDown") { e.preventDefault(); at.current = Math.max(0, Math.min(past.current.length, at.current + (e.key === "ArrowUp" ? -1 : 1))); setV(past.current[at.current] ?? ""); }
  };
  return (
    <div className={css.shell} ref={out}>
      <div role="log" aria-label="Terminal output">{lines.map((l, i) => <p key={i}>{l.at ? <b>{l.at} $ </b> : null}{l.text}</p>)}</div>
      <form onSubmit={submit}><label htmlFor="cmd">{here()} $</label><input id="cmd" value={v} onChange={(e) => setV(e.target.value)} onKeyDown={key} aria-label="Type a command" autoComplete="off" autoCapitalize="none" autoCorrect="off" spellCheck={false} maxLength={200} /></form>
    </div>
  );
}
