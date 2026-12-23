import "server-only";
/** My rapid rating on chess.com right now, checked once a day. Falls back to the one saved in the studio. */
export async function myRating(user: string, saved: string): Promise<number> {
  const keep = (n: number) => Math.min(2000, Math.max(400, Math.round(n)));
  try {
    const r = await fetch(`https://api.chess.com/pub/player/${encodeURIComponent(user.toLowerCase())}/stats`, { headers: { "user-agent": "noahfinkelstein.com" }, next: { revalidate: 86400 }, signal: AbortSignal.timeout(5000) });
    const n = r.ok ? Number((await r.json())?.chess_rapid?.last?.rating) : NaN; if (n) return keep(n);
  } catch {}
  return keep(Number(saved) || 1400);
}
