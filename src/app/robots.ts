import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/types";
export default (): MetadataRoute.Robots => ({ rules: { userAgent: "*", allow: "/", disallow: ["/studio", "/api/"] }, sitemap: `${SITE_URL}/sitemap.xml` });
