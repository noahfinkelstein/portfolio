/* Where edits live: a private Vercel Blob store in production, and a local
   .data/ folder during development (or when STUDIO_LOCAL=1). */

import "server-only";
import fs from "node:fs/promises";
import path from "node:path";
import { BlobPreconditionFailedError, get, put } from "@vercel/blob";

export type StoreMode = "blob" | "local" | "none";
export function storeMode(): StoreMode {
  if (process.env.STUDIO_LOCAL === "1") return "local";
  if (process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID) return "blob";
  return process.env.NODE_ENV === "production" ? "none" : "local";
}
export class ConflictError extends Error {}

const local = (key: string) => {
  const root = path.join(process.cwd(), ".data"), p = path.join(root, key);
  if (!p.startsWith(root + path.sep)) throw new Error("Bad key");
  return p;
};

/** null means "not there". Any other trouble throws, so a failed read can never be mistaken for an empty store. */
export async function readJson<T>(key: string, fresh = false): Promise<{ value: T; etag?: string } | null> {
  const mode = storeMode();
  if (mode === "none") return null;
  if (mode === "local") {
    try { return { value: JSON.parse(await fs.readFile(local(key), "utf8")) as T }; }
    catch (e) { if ((e as NodeJS.ErrnoException).code === "ENOENT") return null; throw e; }
  }
  const r = await get(key, { access: "private", useCache: !fresh });
  if (!r) return null;
  if (r.statusCode !== 200) throw new Error(`Storage answered ${r.statusCode}`);
  return { value: (await new Response(r.stream).json()) as T, etag: r.blob.etag };
}

export async function writeJson(key: string, value: unknown, etag?: string) {
  const body = JSON.stringify(value);
  const mode = storeMode();
  if (mode === "none") throw new Error("Storage isn’t connected.");
  if (mode === "local") { await fs.mkdir(path.dirname(local(key)), { recursive: true }); await fs.writeFile(local(key), body); return; }
  try {
    await put(key, body, { access: "private", contentType: "application/json", addRandomSuffix: false, allowOverwrite: Boolean(etag), ifMatch: etag, cacheControlMaxAge: 60 });
  } catch (e) {
    if (e instanceof BlobPreconditionFailedError) throw new ConflictError("Someone else (or another tab) saved first. Reload and try again.");
    throw e;
  }
}

export async function writeMedia(key: string, data: Buffer, contentType: string) {
  const mode = storeMode();
  if (mode === "none") throw new Error("Storage isn’t connected.");
  if (mode === "local") { await fs.mkdir(path.dirname(local(key)), { recursive: true }); await fs.writeFile(local(key), data); return; }
  await put(key, data, { access: "private", contentType, addRandomSuffix: false });
}

export async function readMedia(key: string): Promise<ReadableStream | Uint8Array<ArrayBuffer> | null> {
  const mode = storeMode();
  if (mode === "none") return null;
  if (mode === "local") { try { return new Uint8Array(await fs.readFile(local(key))); } catch { return null; } }
  const r = await get(key, { access: "private" });
  return r?.statusCode === 200 ? r.stream : null;
}
