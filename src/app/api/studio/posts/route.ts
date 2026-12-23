import { revalidatePath, revalidateTag } from "next/cache";
import { guarded } from "@/lib/guard";
import { readJson, writeJson } from "@/lib/store";
import { KINDS, postTitle, type Post } from "@/lib/types";

const slugify = (s: string) => s.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/['’]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60).replace(/-$/, "");
const str = (v: unknown, max = 200000) => (typeof v === "string" ? v.slice(0, max) : "");
const load = async () => { const r = await readJson<Post[]>("posts.json", true); return { posts: r?.value ?? [], etag: r?.etag }; };
const refresh = () => { revalidateTag("posts"); revalidatePath("/", "layout"); };

export const GET = guarded(async () => Response.json({ posts: (await load()).posts }));

/** Create (no slug) or update. The slug is fixed once a post exists, so links keep working. */
export const PUT = guarded(async (req) => {
  const p = (await req.json()) as Partial<Post>;
  const { posts, etag } = await load();
  const old = p.slug ? posts.find((x) => x.slug === p.slug) : undefined;
  const kind = KINDS.some((k) => k.id === p.kind) ? p.kind! : "article";
  const when = Date.parse(str(p.date, 40));
  const post: Post = {
    slug: old?.slug ?? "", kind, title: str(p.title, 300), body: str(p.body), summary: str(p.summary, 500),
    images: (Array.isArray(p.images) ? p.images : []).filter((i) => /^(\/|https:\/\/)/.test(i?.src ?? "")).map((i) => ({ src: str(i.src, 500), alt: str(i.alt, 500) })),
    url: /^https?:\/\//.test(p.url ?? "") ? str(p.url, 2000) : "",
    draft: Boolean(p.draft), date: new Date(Number.isNaN(when) ? Date.now() : when).toISOString(), updated: new Date().toISOString(),
  };
  // A draft published later is dated when it goes out, unless it was given a future date.
  if (old?.draft && !post.draft && post.date === old.date && Date.parse(post.date) < Date.now()) post.date = post.updated;
  if (!post.slug) {
    const base = slugify(postTitle(post)) || kind;
    let s = base; for (let n = 2; posts.some((x) => x.slug === s); n++) s = `${base}-${n}`;
    post.slug = s;
  }
  await writeJson("posts.json", old ? posts.map((x) => (x.slug === old.slug ? post : x)) : [post, ...posts], etag);
  refresh();
  return Response.json({ post });
});

export const DELETE = guarded(async (req) => {
  const { slug } = (await req.json()) as { slug: string };
  const { posts, etag } = await load();
  await writeJson("posts.json", posts.filter((p) => p.slug !== slug), etag);
  refresh();
  return Response.json({ ok: true });
});
