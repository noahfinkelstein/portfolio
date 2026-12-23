import type { MetadataRoute } from "next";
import { getPosts } from "@/lib/data";
import { SITE_URL } from "@/lib/types";
export const revalidate = 3600;
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  return [...["", "/blog", "/cv"].map((p) => ({ url: SITE_URL + p })), ...(await getPosts()).map((p) => ({ url: `${SITE_URL}/blog/${p.slug}`, lastModified: p.updated }))];
}
