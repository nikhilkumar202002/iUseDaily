import type { MetadataRoute } from "next";
import { publicNavigation } from "./config/public-navigation";
import { indiaToolsPath } from "./config/site";
import { tools } from "./config/tools";
import { absoluteUrl } from "./lib/seo";

export default function sitemap(): MetadataRoute.Sitemap {
  return [...publicNavigation.map(({ href }) => href), "/privacy", indiaToolsPath, ...tools.map(({ href }) => href)]
    .map((path) => ({ url: absoluteUrl(path) }));
}
