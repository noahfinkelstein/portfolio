/* Everything the public pages read. content/site.json is the starting point;
   once something is saved in /studio, the saved copy is what shows. */

import "server-only";
import { unstable_cache } from "next/cache";
import seed from "../../content/site.json";
import { readJson } from "./store";
import type { Post, Site } from "./types";

export const seedSite = seed as Site;
const cachedSite = unstable_cache(async () => (await readJson<Site>("site.json", true))?.value ?? null, ["site"], { tags: ["site"], revalidate: 3600 });
const cachedPosts = unstable_cache(async () => (await readJson<Post[]>("posts.json", true))?.value ?? [], ["posts"], { tags: ["posts"], revalidate: 3600 });

/** Fields added to the site later still get their default. */
export const withDefaults = (s: Site | null): Site => { const v = { ...seedSite, ...(s ?? {}) }; return { ...v, chess: { ...seedSite.chess, ...v.chess }, projects: v.projects.map((p) => ({ ...p, research: p.research ?? false, authors: p.authors ?? "", gallery: p.gallery ?? [], paper: p.paper ?? "", internal: p.internal ?? "" })) }; };


export async function getSite(): Promise<Site> {
  return withDefaults(await cachedSite());
}
export async function getPosts(): Promise<Post[]> {
  return (await cachedPosts()).filter((p) => !p.draft && Date.parse(p.date) <= Date.now()).sort((a, b) => b.date.localeCompare(a.date));
}
