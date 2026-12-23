export type Link = { label: string; href: string };
export type Role = { date: string; role: string; org: string; href: string; place: string; logo: string; summary: string; bullets: string[]; stack: string[]; current: boolean; hidden: boolean; image: string; imageAlt: string };
export type Project = {
  id: string; title: string; date: string; status: string; summary: string; details: string; stack: string[]; links: Link[];
  image: string; video: string; imageAlt: string; featured: boolean; hidden: boolean;
  /** Shown under Research */ research: boolean; authors: string; /** the PDF */ paper: string; /** a note for work that stays private */ internal: string;
  /** `before` turns the picture into a before-and-after slider */ gallery: { src: string; before?: string; alt: string; caption: string }[];
};
export type SocialPost = { url: string; text: string; image: string; alt: string; video: boolean; hidden: boolean };
export type School = { date: string; school: string; degree: string; note: string; logo: string; coursework: string[]; activities: string[] };
export type Site = {
  name: string; tagline: string; description: string; email: string; links: Link[]; about: string[];
  photos: { src: string; alt: string; caption: string }[];
  resume: string; motto: string; /** what I say first at the chess board, whose games it learned from, and a rating for when chess.com can’t be reached */ chess: { line: string; user: string; rating: string };
  classes: { code: string; name: string; needs: string[]; /** its page on Courses@Brown */ link?: string }[];
  books: { title: string; author: string; link: string }[]; films: string[];
  experience: Role[]; projects: Project[]; education: School[]; skills: { label: string; items: string[] }[];
  awards: { title: string; by: string; date: string; note: string; link: string }[];
  /** the shell command beside each section title */ commands: { section: string; text: string }[];
  social: SocialPost[]; /** pull in new X posts when the site has an X key */ autoX: boolean;
  press: { outlet: string; title: string; date: string; url: string }[];
};

export type PostKind = "article" | "note" | "photos" | "link";
export type Post = {
  slug: string; kind: PostKind; title: string; /** ISO timestamp */ date: string; summary: string; body: string;
  images: { src: string; alt: string }[]; url: string; draft: boolean; updated: string;
};
export const KINDS: { id: PostKind; label: string; plural: string }[] = [
  { id: "article", label: "Article", plural: "Articles" },
  { id: "note", label: "Note", plural: "Notes" },
  { id: "photos", label: "Photos", plural: "Photos" },
  { id: "link", label: "Link", plural: "Links" },
];
export const SITE_URL = "https://noahfinkelstein.com";

/** Notes may have no title; this is what to call a post in a list or a tab. */
export function postTitle(p: Pick<Post, "title" | "body" | "kind" | "url">): string {
  if (p.title.trim()) return p.title.trim();
  const t = p.body.replace(/!\[[^\]]*\]\([^)]*\)/g, "").replace(/[#>*_`]/g, "").replace(/\s+/g, " ").trim();
  if (!t && p.url) { try { return `A link to ${new URL(p.url).hostname.replace(/^www\./, "")}`; } catch {} }
  return t ? (t.length > 72 ? `${t.slice(0, 70).trimEnd()}…` : t) : KINDS.find((k) => k.id === p.kind)!.label;
}
export function excerpt(p: Post): string {
  if (p.summary.trim()) return p.summary.trim();
  const t = p.body.replace(/!\[[^\]]*\]\([^)]*\)/g, "").replace(/\[([^\]]+)\]\([^)]*\)/g, "$1").replace(/^\s*(\|.*|https?:\/\/\S+|```.*)$/gm, "").replace(/<[^>]+>/g, "").replace(/[#>*_`]/g, "").replace(/\s+/g, " ").trim();
  return t.length > 190 ? `${t.slice(0, 186).trimEnd()}…` : t;
}
export const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric", timeZone: "America/New_York" });
