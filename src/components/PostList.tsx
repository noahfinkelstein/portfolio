"use client";
import Link from "next/link";
import { useState } from "react";
import { excerpt, formatDate, KINDS, postTitle, type Post } from "@/lib/types";
import css from "./PostList.module.css";

export default function PostList({ posts, filters }: { posts: Post[]; filters?: boolean }) {
  const [kind, setKind] = useState("");
  if (!posts.length) return <p className={css.empty}><img src="/icon.svg" alt="" width={56} height={56} />Nothing here yet. The robot is still thinking about its opening.</p>;
  const kinds = KINDS.filter((k) => posts.some((p) => p.kind === k.id));
  return (
    <>
      {filters && kinds.length > 1 ? <div className={css.filters}>{[{ id: "", plural: "Everything" }, ...kinds].map((k) => <button key={k.id} aria-pressed={kind === k.id} onClick={() => setKind(k.id)}>{k.plural}</button>)}</div> : null}
      <ul className={css.list} role="list">
        {posts.filter((p) => !kind || p.kind === kind).map((p) => {
          const pic = p.images[0]?.src ?? /!\[[^\]]*\]\(([^)\s]+)/.exec(p.body)?.[1];
          return (
            <li key={p.slug}>
              <div><p className={css.meta}>{formatDate(p.date)}, {KINDS.find((k) => k.id === p.kind)!.label.toLowerCase()}</p>
                <h3><Link href={`/blog/${p.slug}`}>{postTitle(p)}</Link></h3>
                {p.title || p.summary ? <p>{excerpt(p)}</p> : null}</div>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {pic ? <img src={pic} alt="" loading="lazy" /> : null}
            </li>
          );
        })}
      </ul>
    </>
  );
}
