import type { Icon as I } from "@/lib/icons";
export default function Icon({ icon, size = 18 }: { icon: I; size?: number }) {
  return <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor" fillRule="evenodd" aria-hidden="true"><path d={icon.path} /></svg>;
}
