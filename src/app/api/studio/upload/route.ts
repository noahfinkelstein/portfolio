import { randomUUID } from "node:crypto";
import { guarded } from "@/lib/guard";
import { writeMedia } from "@/lib/store";

const sniff = (b: Buffer) =>
  b.subarray(0, 4).toString("latin1") === "RIFF" && b.subarray(8, 12).toString("latin1") === "WEBP" ? "webp"
  : b[0] === 0xff && b[1] === 0xd8 ? "jpg"
  : b.subarray(1, 4).toString("latin1") === "PNG" ? "png"
  : b.subarray(0, 3).toString("latin1") === "GIF" ? "gif" : null;

export const POST = guarded(async (req) => {
  const b = Buffer.from(await req.arrayBuffer()), ext = sniff(b);
  if (!ext) return Response.json({ error: "That isn’t a picture this can use. Try a JPG, PNG, WebP or GIF." }, { status: 415 });
  if (b.length > 4_300_000) return Response.json({ error: "That picture is over 4 MB. Try a smaller one." }, { status: 413 });
  const key = `${randomUUID()}.${ext}`;
  await writeMedia(`media/${key}`, b, ext === "jpg" ? "image/jpeg" : `image/${ext}`);
  return Response.json({ src: `/media/${key}` });
});
