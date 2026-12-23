/* A picture cipher built from knight's tours. A password picks the tours; the
   tours say where every tile goes, and where every pixel inside a tile goes.
   A toy: fun to watch, not safe for secrets. */
export type Rng = () => number;
export function rng(key: string): Rng {
  let h = 1779033703 ^ key.length;
  for (let i = 0; i < key.length; i++) { h = Math.imul(h ^ key.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
  const next = () => { h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return (h ^= h >>> 16) >>> 0; };
  let a = next(), b = next(), c = next(), d = next();
  return () => { a |= 0; b |= 0; c |= 0; d |= 0; const t = (((a + b) | 0) + d) | 0; d = (d + 1) | 0; a = b ^ (b >>> 9); b = (c + (c << 3)) | 0; c = (c << 21) | (c >>> 11); c = (c + t) | 0; return (t >>> 0) / 4294967296; };
}
const JUMPS = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]];
/** Every square of an n by n board once, by knight moves: always go where the fewest exits are left, and let the key break ties. */
export function tour(r: Rng, n: number): number[] {
  for (;;) {
    const seen = new Uint8Array(n * n), path = [(r() * n * n) | 0]; seen[path[0]] = 1;
    const from = (i: number) => { const x = i % n, y = (i / n) | 0, out: number[] = []; for (const [dx, dy] of JUMPS) { const a = x + dx, b = y + dy; if (a >= 0 && b >= 0 && a < n && b < n && !seen[b * n + a]) out.push(b * n + a); } return out; };
    while (path.length < n * n) {
      let best = -1, low = 99;
      for (const j of from(path[path.length - 1])) { const v = from(j).length + r() * 0.9; if (v < low) { low = v; best = j; } }
      if (best < 0) break; seen[best] = 1; path.push(best);
    }
    if (path.length === n * n) return path;
  }
}
const N = 16, ROUNDS = 3;
export const SIZE = N * N;
/** Where each pixel of a 256 by 256 picture ends up, and the mask for its colours. */
function plan(key: string) {
  const r = rng(key), walk = tour(r, N), tours = [walk, ...Array.from({ length: ROUNDS * 2 - 1 }, () => tour(r, N))], to = new Uint32Array(SIZE * SIZE), mask = new Uint8Array(SIZE * SIZE * 3);
  for (let i = 0; i < to.length; i++) {
    const x = i % SIZE, y = (i / SIZE) | 0; let hi = ((y / N) | 0) * N + ((x / N) | 0), lo = (y % N) * N + (x % N);
    // Move the tile, move the pixel inside it, then swap the two so the next round mixes them.
    for (let k = 0; k < ROUNDS; k++) { const h = tours[k * 2][hi], l = tours[k * 2 + 1][lo]; hi = l; lo = (h + l) % (N * N); }
    to[i] = (((hi / N) | 0) * N + ((lo / N) | 0)) * SIZE + (hi % N) * N + (lo % N);
  }
  for (let i = 0; i < mask.length; i++) mask[i] = (r() * 256) | 0;
  return { walk, to, mask };
}
export function scramble(px: Uint8ClampedArray, key: string) {
  const { walk, to, mask } = plan(key), out = new Uint8ClampedArray(px.length);
  for (let i = 0; i < to.length; i++) { const j = to[i]; for (let c = 0; c < 3; c++) out[j * 4 + c] = px[i * 4 + c] ^ mask[j * 3 + c]; out[j * 4 + 3] = 255; }
  return { px: out, walk };
}
export function unscramble(px: Uint8ClampedArray, key: string) {
  const { walk, to, mask } = plan(key), out = new Uint8ClampedArray(px.length);
  for (let i = 0; i < to.length; i++) { const j = to[i]; for (let c = 0; c < 3; c++) out[i * 4 + c] = px[j * 4 + c] ^ mask[j * 3 + c]; out[i * 4 + 3] = 255; }
  return { px: out, walk: walk.slice().reverse() };
}
