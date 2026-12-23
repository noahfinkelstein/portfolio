import type { Metadata } from "next";
import RoomView from "@/components/RoomView";
import PostList from "@/components/PostList";
import { getPosts } from "@/lib/data";
import css from "./blog.module.css";
export const revalidate = 3600;
export const metadata: Metadata = { title: "Blog", description: "Articles, notes, photos and links from Noah Finkelstein." };
export default async function Blog() {
  return <div className={`wrap page ${css.narrow}`}><h1 className={css.h1}>Blog</h1><p><a href="/feed.xml">RSS</a></p><RoomView /><PostList posts={await getPosts()} filters /></div>;
}
