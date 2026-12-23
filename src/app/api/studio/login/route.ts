import { signIn, signOut } from "@/lib/auth";
export async function POST(req: Request) {
  const { password } = (await req.json().catch(() => ({}))) as { password?: unknown };
  const ok = typeof password === "string" && (await signIn(password));
  // A second cookie the pages can read, so Edit links show up for me. It opens nothing by itself.
  return Response.json({ ok }, { status: ok ? 200 : 401, headers: ok ? { "set-cookie": `studio_on=1; Path=/; Max-Age=${30 * 86400}; SameSite=Lax` } : {} });
}
export async function DELETE() { await signOut(); return Response.json({ ok: true }, { headers: { "set-cookie": "studio_on=; Path=/; Max-Age=0; SameSite=Lax" } }); }
