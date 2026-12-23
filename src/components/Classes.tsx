"use client";
/* Every class, by department. Point at one to light up what it builds on and what it leads to. */
import { useRef, useState } from "react";
import { time } from "@/lib/clock";
import { blit, usePixels } from "@/lib/usePixels";
import { gates } from "@/scene/render";
import css from "./Classes.module.css";
type Class = { code: string; name: string; needs: string[]; link?: string };
const DEPT: Record<string, string> = { CSCI: "Computer science", MATH: "Math", APMA: "Math", PHYS: "Physics" };
export default function Classes({ classes }: { classes: Class[] }) {
  const open = useRef(0), [hot, setHot] = useState("");
  const gate = usePixels((c, _t, dt, cv) => { open.current = dt ? Math.min(1, open.current + dt * 0.42) : 0.85; const w = Math.max(200, Math.min(640, Math.ceil(cv.clientWidth / 2))); if (cv.width !== w) cv.width = w; const k = open.current; blit(c, gates(w, 96, time(), k * k * (3 - 2 * k) * 0.9)); }, { fps: 12 });
  const by = new Map(classes.map((c) => [c.code, c]));
  const walk = (code: string, next: (c: string) => string[], out = new Set<string>()) => { for (const n of next(code)) if (!out.has(n)) { out.add(n); walk(n, next, out); } return out; };
  const before = hot ? walk(hot, (c) => (by.get(c)?.needs ?? []).filter((n) => by.has(n))) : null, after = hot ? walk(hot, (c) => classes.filter((x) => x.needs.includes(c)).map((x) => x.code)) : null;
  const depts = [...new Set(classes.map((c) => DEPT[c.code.split(" ")[0]] ?? "Everything else"))];
  const state = (c: string) => (!hot ? undefined : c === hot ? "here" : before!.has(c) ? "before" : after!.has(c) ? "after" : "off");
  return (
    <>
      <canvas ref={gate} width={480} height={96} className={css.gates} role="img" aria-label="Brown’s Van Wickle Gates swinging open" />
      <div className={css.depts}>
        {depts.map((d) => (
          <section key={d} aria-label={d}><h4>{d}</h4>
            <ul role="list">{classes.filter((c) => (DEPT[c.code.split(" ")[0]] ?? "Everything else") === d).map((c) => (
              <li key={c.code} data-state={state(c.code)} onPointerEnter={() => setHot(c.code)} onPointerLeave={() => setHot("")} onFocus={() => setHot(c.code)} onBlur={() => setHot("")}>{c.link ? <a href={c.link} target="_blank" rel="noopener">{c.name}</a> : c.name}</li>))}</ul>
          </section>
        ))}
      </div>
    </>
  );
}
