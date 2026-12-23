import "server-only";
import * as simple from "simple-icons";
export type Icon = { path: string; hex: string };
const ALIAS: Record<string, string> = { "c/c++": "cplusplus", "c++": "cplusplus", java: "openjdk", cuda: "nvidia", "ci/cd": "githubactions", sh: "gnubash", "claude api": "claude", node: "nodedotjs", swiftui: "swift", spritekit: "swift", cytoscape: "cytoscapedotjs", calendly: "calendly", keras: "keras" };
// Not in the icon set.
const EXTRA: Record<string, Icon> = { linkedin: { hex: "0A66C2", path: "M2 2h20v20H2zM5 9.5V19h3V9.5zM5 5v3h3V5zM10 9.5V19h3v-5c0-2.6 3-2.6 3 0v5h3v-5.6c0-4.6-4.6-5-6-2.6V9.5z" } };
const table = simple as unknown as Record<string, { path: string; hex: string } | undefined>;
export function iconFor(name: string): Icon | null {
  const k = name.toLowerCase().trim();
  if (EXTRA[k]) return EXTRA[k];
  const slug = ALIAS[k] ?? k.replace(/\+/g, "plus").replace(/\./g, "dot").replace(/[^a-z0-9]/g, "");
  const i = slug ? table[`si${slug[0].toUpperCase()}${slug.slice(1)}`] : undefined;
  return i ? { path: i.path, hex: i.hex } : null;
}
export const iconsFor = (names: string[]) => Object.fromEntries(names.flatMap((n) => { const i = iconFor(n); return i ? [[n, i]] : []; })) as Record<string, Icon>;
