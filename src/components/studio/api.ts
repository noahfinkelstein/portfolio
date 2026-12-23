export async function call<T>(url: string, method: string, body?: unknown): Promise<T> {
  let r: Response;
  try { r = await fetch(url, { method, ...(body === undefined ? {} : body instanceof Blob ? { body } : { headers: { "content-type": "application/json" }, body: JSON.stringify(body) }) }); }
  catch { throw new Error("No connection. Your text is still here; try again when you’re online."); }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error((j as { error?: string }).error ?? "That didn’t work. Try again in a moment.");
  return j as T;
}
/** Shrinks a photo in the browser before upload. Re-encoding also drops its location data. GIFs go up as they are. */
export async function upload(file: File): Promise<string> {
  let blob: Blob = file;
  if (file.type !== "image/gif" && file.type !== "application/pdf") {
    let bmp: ImageBitmap;
    try { bmp = await createImageBitmap(file, { imageOrientation: "from-image" }); }
    catch { throw new Error(`This browser can’t open ${file.name}. Export it as a JPG and try again.`); }
    const k = Math.min(1, 2200 / Math.max(bmp.width, bmp.height)), c = document.createElement("canvas");
    c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
    for (const q of [0.86, 0.7, 0.5]) { blob = await new Promise<Blob>((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error("Couldn’t read that picture."))), "image/webp", q)); if (blob.size < 3_800_000) break; }
  }
  return (await call<{ src: string }>("/api/studio/upload", "POST", blob)).src;
}
