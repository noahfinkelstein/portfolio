import { signIn, signOut } from "@/lib/auth";
export async function POST(req: Request) {
  const { password } = (await req.json().catch(() => ({}))) as { password?: unknown };
  const ok = typeof password === "string" && (await signIn(password));
  return Response.json({ ok }, { status: ok ? 200 : 401 });
}
export async function DELETE() { await signOut(); return Response.json({ ok: true }); }
