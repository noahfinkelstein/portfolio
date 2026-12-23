import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import "katex/dist/katex.min.css";
import { getPosts } from "@/lib/data";
import { renderMarkdown } from "@/lib/markdown";
import { excerpt, formatDate, postTitle } from "@/lib/types";
import css from "../blog.module.css";
export const revalidate = 3600;
type P = { params: Promise<{ slug: string }> };
export const generateStaticParams = async () => (await getPosts()).map(({ slug }) => ({ slug }));
const find = async (p: P) => { const { slug } = await p.params; return (await getPosts()).find((x) => x.slug === slug); };
export async function generateMetadata(p: P): Promise<Metadata> {
  const post = await find(p);
  return post ? { title: postTitle(post), description: excerpt(post), openGraph: { type: "article", publishedTime: post.date, ...(post.images[0] ? { images: [post.images[0].src] } : {}) } } : {};
}
export default async function PostPage(p: P) {
  const post = await find(p);
  if (!post) notFound();
  return (
    <article className={`wrap page ${css.narrow}`}>
      <p className={css.meta}><time dateTime={post.date}>{formatDate(post.date)}</time></p>
      <h1 className={post.title ? css.h1 : "sr-only"}>{postTitle(post)}</h1>
      {post.summary ? <p className={css.sum}>{post.summary}</p> : null}
      {post.url ? <p className={css.link}><a className="btn" href={post.url} target="_blank" rel="noopener">Read it on {new URL(post.url).hostname.replace(/^www\./, "")}</a></p> : null}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {post.images.length ? <div className={css.photos}>{post.images.map((i) => <img key={i.src} src={i.src} alt={i.alt} />)}</div> : null}
      <div className="prose" dangerouslySetInnerHTML={{ __html: await renderMarkdown(post.body) }} />
      <p className={css.back}><Link href="/blog">All posts</Link></p>
    </article>
  );
}
