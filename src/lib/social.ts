/* Turns the address of a post on X or LinkedIn into everything we need to
   show it. Both sites build the time into the post's number. */
export type Social = { site: "X" | "LinkedIn"; id: string; embed: string; date: string };
const ms = (id: string, epoch: number) => new Date(Number(BigInt(id) >> BigInt(22)) + epoch).toISOString();
export function parseSocial(url: string): Social | null {
  const x = /^https:\/\/(?:www\.|mobile\.)?(?:x|twitter)\.com\/\w+\/status\/(\d{10,20})/.exec(url.trim());
  if (x) return { site: "X", id: x[1], embed: `https://platform.twitter.com/embed/Tweet.html?id=${x[1]}&dnt=true`, date: ms(x[1], 1288834974657) };
  const l = /^https:\/\/(?:[a-z]{2,3}\.)?linkedin\.com\/\S*?(activity|share|ugcPost)(?::|-|%3A)(\d{15,20})/i.exec(url.trim());
  if (l) { const kind = /ugc/i.test(l[1]) ? "ugcPost" : l[1].toLowerCase(); return { site: "LinkedIn", id: l[2], embed: `https://www.linkedin.com/embed/feed/update/urn:li:${kind}:${l[2]}`, date: ms(l[2], 0) }; }
  return null;
}
