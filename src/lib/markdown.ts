/* Markdown to HTML for posts: tables, footnotes, $math$, and a YouTube, X
   or LinkedIn post link on a line of its own becomes the real thing. Raw HTML in a post is dropped. */

import "server-only";
import rehypeKatex from "rehype-katex";
import rehypeSlug from "rehype-slug";
import rehypeStringify from "rehype-stringify";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import remarkParse from "remark-parse";
import remarkRehype from "remark-rehype";
import { unified } from "unified";
import { parseSocial } from "./social";

type Node = { type: string; tagName?: string; value?: string; properties?: Record<string, unknown>; children?: Node[] };
const YT = /^https:\/\/(?:www\.)?(?:youtube\.com\/watch\?v=|youtu\.be\/)([\w-]{11})(?:[?&].*)?$/;

function polish() {
  return (tree: Node) => {
    const walk = (n: Node) => {
      for (const c of n.children ?? []) {
        if (c.tagName === "p" && c.children?.length === 1 && c.children[0].tagName === "a") {
          const id = YT.exec(String(c.children[0].properties?.href ?? ""))?.[1];
          if (id) {
            c.tagName = "div"; c.properties = { className: ["video"] };
            c.children = [{ type: "element", tagName: "iframe", properties: { src: `https://www.youtube-nocookie.com/embed/${id}`, title: "Video", loading: "lazy", allowFullScreen: true }, children: [] }];
            continue;
          }
          const s = parseSocial(String(c.children[0].properties?.href ?? ""));
          if (s) {
            c.tagName = "div"; c.properties = { className: ["social"], dataSite: s.site };
            c.children = [{ type: "element", tagName: "iframe", properties: { src: s.embed, title: `Post on ${s.site}`, loading: "lazy", allowFullScreen: true }, children: [] }];
            continue;
          }
        }
        if (c.tagName === "p" && c.children?.length === 1 && c.children[0].tagName === "img") {
          const img = c.children[0], cap = String(img.properties?.title ?? "");
          if (img.properties) { delete img.properties.title; img.properties.loading = "lazy"; }
          c.tagName = "figure";
          if (cap) c.children.push({ type: "element", tagName: "figcaption", properties: {}, children: [{ type: "text", value: cap }] });
        }
        const href = c.tagName === "a" ? String(c.properties?.href ?? "") : "";
        if (/^\s*(javascript|data|vbscript):/i.test(href)) delete c.properties!.href;
        else if (/^https?:/.test(href)) c.properties = { ...c.properties, target: "_blank", rel: "noopener" };
        walk(c);
      }
    };
    walk(tree);
  };
}
const pipeline = unified().use(remarkParse).use(remarkGfm).use(remarkMath).use(remarkRehype).use(rehypeSlug).use(polish as never).use(rehypeKatex).use(rehypeStringify);
export const renderMarkdown = async (md: string) => String(await pipeline.process(md));
