/* One person, one password. STUDIO_PASSWORD is set in the Vercel project; a
   signed cookie keeps you in for 30 days. Changing the password signs every
   device out. */

import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

const COOKIE = "studio", DAYS = 30, MIN = 12;
export const passwordReady = () => (process.env.STUDIO_PASSWORD ?? "").length >= MIN;
const sign = (v: string) => createHmac("sha256", process.env.STUDIO_PASSWORD!).update(`studio:${v}`).digest("hex");
const same = (a: string, b: string) => {
  const h = (v: string) => createHmac("sha256", "compare").update(v).digest();
  return timingSafeEqual(h(a), h(b));
};

export async function signedIn(): Promise<boolean> {
  if (!passwordReady()) return false;
  const [exp, mac] = ((await cookies()).get(COOKIE)?.value ?? "").split(".");
  return Boolean(exp && mac) && Number(exp) > Date.now() && same(mac, sign(exp));
}
export async function signIn(password: string): Promise<boolean> {
  if (!passwordReady() || !same(password, process.env.STUDIO_PASSWORD!)) {
    await new Promise((r) => setTimeout(r, 900));
    return false;
  }
  const exp = String(Date.now() + DAYS * 864e5);
  (await cookies()).set(COOKIE, `${exp}.${sign(exp)}`, { httpOnly: true, sameSite: "strict", secure: process.env.NODE_ENV === "production" && process.env.STUDIO_LOCAL !== "1", path: "/", maxAge: DAYS * 86400 });
  return true;
}
export async function signOut() { (await cookies()).delete(COOKIE); }
