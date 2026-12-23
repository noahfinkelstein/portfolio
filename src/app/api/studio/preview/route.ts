import { guarded } from "@/lib/guard";
import { renderMarkdown } from "@/lib/markdown";
export const POST = guarded(async (req) => Response.json({ html: await renderMarkdown(((await req.json()) as { body: string }).body) }));
