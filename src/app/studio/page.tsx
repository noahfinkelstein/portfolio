import type { Metadata } from "next";
import "katex/dist/katex.min.css";
import { passwordReady, signedIn } from "@/lib/auth";
import { withDefaults } from "@/lib/data";
import { readJson, storeMode } from "@/lib/store";
import type { Post, Site } from "@/lib/types";
import Login from "@/components/studio/Login";
import Studio from "@/components/studio/Studio";
import css from "@/components/studio/studio.module.css";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Studio", robots: { index: false, follow: false } };

export default async function StudioPage() {
  const store = storeMode() !== "none", pass = passwordReady();
  if (!store || !pass) return (
    <div className={`wrap ${css.gate}`}><h1>Two steps to switch the studio on</h1>
      <ol>
        <li data-done={store}>{store ? "Storage is connected." : "In your Vercel project, open Storage, create a Blob store with private access and connect it to this project."}</li>
        <li data-done={pass}>{pass ? "Your password is set." : "In Settings, Environment Variables, add STUDIO_PASSWORD with a password of at least 12 characters."}</li>
      </ol><p>Then redeploy and come back here.</p></div>
  );
  if (!(await signedIn())) return <Login />;
  const [site, posts] = await Promise.all([readJson<Site>("site.json", true), readJson<Post[]>("posts.json", true)]);
  return <Studio site={withDefaults(site?.value ?? null)} posts={posts?.value ?? []} />;
}
