"use client";
import { usePathname } from "next/navigation";
import { useRef, useState, useEffect } from "react";
import { time } from "@/lib/clock";
import type { Icon as I } from "@/lib/icons";
import type { Link as L } from "@/lib/types";
import { blit, usePixels } from "@/lib/usePixels";
import { boston } from "@/scene/render";
import Icon from "./Icon";
import css from "./Footer.module.css";

export default function Footer({ email, links, icons, motto, cmd }: { email: string; links: L[]; icons: Record<string, I>; motto: string; cmd?: string }) {
  const path = usePathname();
  return path.startsWith("/studio") ? null : <Inner {...{ email, links, icons, motto, cmd }} />;
}
function Inner({ email, links, icons, motto, cmd }: { email: string; links: L[]; icons: Record<string, I>; motto: string; cmd?: string }) {
  const [copied, setCopied] = useState(false), bot = useRef({ x: 40, rolling: false, look: 0, joy: 0 }), goal = useRef(120);
  // The rook follows your pointer along the Esplanade.
  useEffect(() => { const m = (e: PointerEvent) => { goal.current = e.clientX; }; addEventListener("pointermove", m, { passive: true }); return () => removeEventListener("pointermove", m); }, []);
  const ref = usePixels((c, t, dt, cv) => {
    const k = cv.clientWidth < 720 ? 2 : 3, w = Math.max(200, Math.ceil(cv.clientWidth / k)), b = bot.current; if (cv.width !== w) cv.width = w; cv.style.height = `${86 * k}px`;
    const d = Math.max(2, Math.min(w - 16, goal.current / k - 6)) - b.x; b.rolling = Math.abs(d) > 2; if (b.rolling) b.x += Math.sign(d) * Math.min(Math.abs(d), dt * 62); b.look += (Math.max(-1, Math.min(1, d / 30)) - b.look) * Math.min(1, dt * 8); b.joy = Math.max(0, b.joy - dt);
    blit(c, boston(w, 86, time(), t, b));
  }, { fps: 14 });
  return (
    <footer className={css.footer}>
      <div className={`wrap ${css.row}`}>
        {cmd ? <p className={css.prompt} aria-hidden="true">{cmd}</p> : null}
        <h2>Say hello</h2>
        <p className={css.mail}><a href={`mailto:${email}`}>{email}</a><button onClick={() => navigator.clipboard.writeText(email).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1500); })}>{copied ? "Copied" : "Copy"}</button></p>
        <ul role="list">{links.map((l) => <li key={l.href}><a href={l.href} target="_blank" rel="me noopener">{icons[l.label] ? <Icon icon={icons[l.label]} /> : null}{l.label}</a></li>)}<li><a href="/feed.xml">RSS</a></li></ul>
        {motto ? <p className={css.motto} lang="la">{motto}</p> : null}
      </div>
      <canvas ref={ref} width={480} height={86} className={css.strip} onClick={() => { bot.current.joy = 1.2; }} role="img" aria-label="Boston at the end of the line: the Prudential, the Hancock, the Custom House, the Zakim Bridge and a Green Line trolley" />
    </footer>
  );
}
