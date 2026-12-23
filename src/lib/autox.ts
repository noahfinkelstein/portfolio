/* New posts from X, through X's official API. Needs X_BEARER_TOKEN; without it
   the site shows the posts saved in the studio. Asks twice a day for five
   posts, so it costs pennies a month. A failed refresh keeps the last good one. */
import "server-only";
import { unstable_cache } from "next/cache";
import type { SocialPost } from "./types";

type Tweet = { id: string; text: string; note_tweet?: { text: string }; attachments?: { media_keys?: string[] } };
type Media = { media_key: string; type: string; url?: string; preview_image_url?: string; alt_text?: string };
const ask = async <T,>(path: string, revalidate: number): Promise<T> => {
  const r = await fetch(`https://api.x.com/2/${path}`, { headers: { authorization: `Bearer ${process.env.X_BEARER_TOKEN}` }, next: { revalidate }, signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw new Error(`X answered ${r.status}`);
  return (await r.json()) as T;
};
const plain = (t: string) => t.replace(/\s*https:\/\/t\.co\/\w+\s*$/g, "").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").trim();
export function toPosts(handle: string, d: { data?: Tweet[]; includes?: { media?: Media[] } }): SocialPost[] {
  const media = new Map((d.includes?.media ?? []).map((m) => [m.media_key, m]));
  return (d.data ?? []).map((t) => {
    const m = media.get(t.attachments?.media_keys?.[0] ?? ""), full = plain(t.note_tweet?.text ?? t.text);
    return { url: `https://x.com/${handle}/status/${t.id}`, text: full.length > 420 ? `${full.slice(0, 400).replace(/\s+\S*$/, "")}…` : full, image: m?.url ?? m?.preview_image_url ?? "", alt: m?.alt_text ?? "", video: m?.type === "video" || m?.type === "animated_gif", hidden: false };
  });
}
const cached = unstable_cache(async (handle: string) => {
  const u = await ask<{ data: { id: string } }>(`users/by/username/${handle}`, 2592000);
  return toPosts(handle, await ask(`users/${u.data.id}/tweets?max_results=5&exclude=replies,retweets&tweet.fields=note_tweet,attachments&expansions=attachments.media_keys&media.fields=url,preview_image_url,type,alt_text`, 43200));
}, ["auto-x"], { revalidate: 43200 });
export async function newFromX(profile: string | undefined): Promise<SocialPost[]> {
  const handle = /(?:x|twitter)\.com\/(\w+)/.exec(profile ?? "")?.[1];
  if (!handle || !process.env.X_BEARER_TOKEN) return [];
  try { return await cached(handle); } catch (e) { console.error("X posts:", (e as Error).message); return []; }
}
