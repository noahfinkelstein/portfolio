import { revalidatePath, revalidateTag } from "next/cache";
import { seedSite } from "@/lib/data";
import { guarded } from "@/lib/guard";
import { readJson, writeJson } from "@/lib/store";

/** The saved copy must have the same shape as content/site.json, field for field. */
function shaped(like: unknown, v: unknown): boolean {
  if (Array.isArray(like)) return Array.isArray(v) && v.length <= 200 && v.every((x) => like.length === 0 || shaped(like[0], x));
  if (like && typeof like === "object") return Boolean(v) && typeof v === "object" && Object.entries(like).every(([k, l]) => shaped(l, (v as Record<string, unknown>)[k]));
  return typeof v === typeof like;
}
export const PUT = guarded(async (req) => {
  const site = await req.json();
  if (!shaped(seedSite, site)) return Response.json({ error: "Something in the form is missing. Reload the studio and try again." }, { status: 400 });
  const cur = await readJson("site.json", true);
  await writeJson("site.json", site, cur?.etag);
  revalidateTag("site"); revalidatePath("/", "layout");
  return Response.json({ ok: true });
});
