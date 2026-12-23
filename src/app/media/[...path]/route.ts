import { readMedia } from "@/lib/store";
const TYPES: Record<string, string> = { webp: "image/webp", jpg: "image/jpeg", png: "image/png", gif: "image/gif", pdf: "application/pdf" };
export async function GET(_: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const name = (await params).path.join("/"), m = /^[0-9a-f-]{36}\.(webp|jpg|png|gif|pdf)$/.exec(name);
  const body = m && (await readMedia(`media/${name}`));
  if (!body) return new Response("Not found", { status: 404 });
  return new Response(body, { headers: { "content-type": TYPES[m[1]], "cache-control": "public, max-age=31536000, s-maxage=31536000, immutable" } });
}
