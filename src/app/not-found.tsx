import Link from "next/link";
export default function NotFound() {
  return <div className="wrap page" style={{ display: "grid", gap: "1rem", justifyItems: "start" }}><img src="/icon.svg" alt="" width={112} height={112} style={{ imageRendering: "pixelated" }} /><h1 style={{ font: "800 2rem/1.2 var(--mono)" }}>The turkey hasn’t seen that page</h1><p>It may have moved, or it was never here.</p><Link className="btn" href="/">Go home</Link></div>;
}
