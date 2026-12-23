import "server-only";
import seed from "../../content/commits.json";
export type Commits = { start: string; days: number[]; live: boolean };
/** A year of GitHub contributions, one number a day. Falls back to the copy in content/ if GitHub can't be read. */
export async function getCommits(user = "noahfinkelstein"): Promise<Commits> {
  try {
    const r = await fetch(`https://github.com/users/${user}/contributions`, { headers: { "x-requested-with": "XMLHttpRequest" }, next: { revalidate: 21600 }, signal: AbortSignal.timeout(6000) });
    const html = r.ok ? await r.text() : "", tips = new Map<string, number>(), days: [string, number][] = [];
    for (const m of html.matchAll(/<tool-tip[^>]*for="([^"]+)"[^>]*>\s*([\d,]+|No) contribution/g)) tips.set(m[1], m[2] === "No" ? 0 : Number(m[2].replace(/,/g, "")));
    for (const m of html.matchAll(/<td[^>]*data-date="([\d-]+)"[^>]*>/g)) { const id = /id="([^"]+)"/.exec(m[0])?.[1]; if (id && tips.has(id)) days.push([m[1], tips.get(id)!]); }
    days.sort((a, b) => a[0].localeCompare(b[0]));
    if (days.length > 300) return { start: days[0][0], days: days.map((d) => d[1]), live: true };
  } catch {}
  return { ...seed, live: false };
}
