import { getPosts, getSite } from "@/lib/data";
import { renderMarkdown } from "@/lib/markdown";
import { postTitle, SITE_URL } from "@/lib/types";
export const revalidate = 3600;
const x = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
export async function GET() {
  const [site, posts] = await Promise.all([getSite(), getPosts()]);
  const items = await Promise.all(posts.slice(0, 30).map(async (p) => {
    const html = p.images.map((i) => `<img src="${x(new URL(i.src, SITE_URL).href)}" alt="${x(i.alt)}">`).join("") + (p.url ? `<p><a href="${x(p.url)}">${x(p.url)}</a></p>` : "") + (await renderMarkdown(p.body)).replace(/src="\//g, `src="${SITE_URL}/`);
    return `<item><title>${x(postTitle(p))}</title><link>${SITE_URL}/blog/${p.slug}</link><guid>${SITE_URL}/blog/${p.slug}</guid><pubDate>${new Date(p.date).toUTCString()}</pubDate><description>${x(html)}</description></item>`;
  }));
  return new Response(`<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>${x(site.name)}</title><link>${SITE_URL}/blog</link><description>${x(site.description)}</description>${items.join("")}</channel></rss>`, { headers: { "content-type": "application/rss+xml; charset=utf-8" } });
}
