import "server-only";
import type { Project } from "./types";
/** Leaves out links to my GitHub repositories that aren't public (yet). Checked once an hour. */
export async function openLinks(projects: Project[]): Promise<Project[]> {
  const urls = [...new Set(projects.flatMap((p) => p.links.map((l) => l.href)).filter((h) => /^https:\/\/github\.com\/[\w-]+\/[\w.-]+\/?$/.test(h)))];
  const shut = new Set((await Promise.all(urls.map(async (u) => { try { return (await fetch(u, { method: "HEAD", next: { revalidate: 3600 }, signal: AbortSignal.timeout(5000) })).status === 404 ? u : ""; } catch { return ""; } }))).filter(Boolean));
  return shut.size ? projects.map((p) => ({ ...p, status: p.status === "Open source" && p.links.some((l) => shut.has(l.href)) ? "" : p.status, links: p.links.filter((l) => !shut.has(l.href)) })) : projects;
}
