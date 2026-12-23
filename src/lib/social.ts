/* Turns the address of a post on X, LinkedIn or Instagram into everything we
   need to show it. All three build the time into the post's number. */
import type { SocialPost } from "./types";
export type Social = { site: "X" | "LinkedIn" | "Instagram"; id: string; embed: string; date: string };
const ms = (id: string, epoch: number) => new Date(Number(BigInt(id) >> BigInt(22)) + epoch).toISOString();
export function parseSocial(url: string): Social | null {
  const x = /^https:\/\/(?:www\.|mobile\.)?(?:x|twitter)\.com\/\w+\/status\/(\d{10,20})/.exec(url.trim());
  if (x) return { site: "X", id: x[1], embed: `https://platform.twitter.com/embed/Tweet.html?id=${x[1]}&dnt=true`, date: ms(x[1], 1288834974657) };
  const l = /^https:\/\/(?:[a-z]{2,3}\.)?linkedin\.com\/\S*?(activity|share|ugcPost)(?::|-|%3A)(\d{15,20})/i.exec(url.trim());
  if (l) { const kind = /ugc/i.test(l[1]) ? "ugcPost" : l[1].toLowerCase(); return { site: "LinkedIn", id: l[2], embed: `https://www.linkedin.com/embed/feed/update/urn:li:${kind}:${l[2]}`, date: ms(l[2], 0) }; }
  const i = /^https:\/\/(?:www\.)?instagram\.com\/(?:[\w.]+\/)?(p|reel)\/([\w-]{8,14})(?:[/?]|$)/.exec(url.trim());
  if (i) {
    const n = [...i[2].slice(0, 11)].reduce((a, c) => a * BigInt(64) + BigInt("ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_".indexOf(c)), BigInt(0));
    return { site: "Instagram", id: i[2], embed: `https://www.instagram.com/${i[1]}/${i[2]}/embed/`, date: new Date(Number(n >> BigInt(23)) + 1314220021721).toISOString() };
  }
  return null;
}

/** Saved posts plus new ones, newest first. A saved copy wins, so edits and hiding in the studio stick. */
export function mergePosts(saved: SocialPost[], fresh: SocialPost[]): SocialPost[] {
  const seen = new Map<string, { p: SocialPost; date: string }>();
  for (const p of [...saved, ...fresh]) { const s = parseSocial(p.url); if (s && !seen.has(s.site + s.id)) seen.set(s.site + s.id, { p, date: s.date }); }
  return [...seen.values()].filter((x) => !x.p.hidden).sort((a, b) => b.date.localeCompare(a.date)).map((x) => x.p);
}
