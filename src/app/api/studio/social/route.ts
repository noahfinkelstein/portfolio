import { guarded } from "@/lib/guard";
import { parseSocial } from "@/lib/social";
const ENT: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', "#39": "'", nbsp: " ", mdash: "—" };
/** The words of a public X post, from X's own embed service. It needs no key. */
export const POST = guarded(async (req) => {
  const { url } = (await req.json()) as { url: string }, s = parseSocial(String(url));
  if (s?.site !== "X") return Response.json({ error: "That isn’t the address of a post on X." }, { status: 400 });
  const fail = () => Response.json({ error: "X didn’t send the words. Paste them below; the post will still show." }, { status: 502 });
  try {
    const r = await fetch(`https://publish.twitter.com/oembed?omit_script=1&dnt=1&url=${encodeURIComponent(`https://twitter.com/i/status/${s.id}`)}`, { signal: AbortSignal.timeout(6000) });
    if (!r.ok) return fail();
    const html = String(((await r.json()) as { html?: string }).html ?? ""), p = /<p[^>]*>([\s\S]*?)<\/p>/.exec(html)?.[1];
    if (!p) return fail();
    const text = p.replace(/<br\s*\/?>/g, "\n").replace(/<[^>]+>/g, "").replace(/&([#\w]+);/g, (m, k: string) => ENT[k] ?? m).replace(/\s*(?:https:\/\/t\.co\/\w+|pic\.twitter\.com\/\w+)\s*$/g, "").trim();
    return Response.json({ text });
  } catch { return fail(); }
});
