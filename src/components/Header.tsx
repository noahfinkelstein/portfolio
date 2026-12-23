"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { setTheme, startClock, useClock } from "@/lib/clock";
import css from "./Header.module.css";

export default function Header({ name, resume }: { name: string; resume: string }) {
  const path = usePathname(), { theme } = useClock();
  useEffect(startClock, []);
  if (path.startsWith("/studio")) return null;
  const items = [["Experience", "/#experience"], ["Projects", "/#projects"], ["Room", "/#room"], ["Posts", "/#social"], ["Blog", "/blog"]];
  return (
    <header className={css.header} data-print-hide>
      <div className={`wrap ${css.row}`}>
        <Link href="/" className={css.mark} aria-label={`${name}, home`}><img src="/icon.svg" alt="" width={40} height={40} /></Link>
        <nav aria-label="Main" className={css.nav}>
          {items.map(([l, h]) => <Link key={h} href={h} aria-current={path.startsWith(h) ? "page" : undefined}>{l}</Link>)}
          <a href={resume} download className={css.resume}>Resume</a>
          <button className={css.switch} onClick={() => setTheme(theme === "light" ? "dark" : "light")} aria-label={theme === "light" ? "Switch to night" : "Switch to day"}><span /></button>
        </nav>
      </div>
    </header>
  );
}
