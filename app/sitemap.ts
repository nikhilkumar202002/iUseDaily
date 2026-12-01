import type { MetadataRoute } from "next";
import { publicNavigation } from "./config/public-navigation";
import { tools } from "./config/tools";
import { absoluteUrl } from "./lib/seo";

export default function sitemap(): MetadataRoute.Sitemap {
  return [...publicNavigation.map(({ href }) => href), "/privacy", ...tools.map(({ href }) => href)]
    .map((path) => ({ url: absoluteUrl(path) }));
}
