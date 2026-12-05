import type { MetadataRoute } from "next";
import { indexableRoutes } from "./config/public-routes";
import { site } from "./config/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return indexableRoutes.map(({ path, lastModified }) => ({
    url: new URL(path, site.productionOrigin).href,
    ...(lastModified && { lastModified }),
  }));
}
