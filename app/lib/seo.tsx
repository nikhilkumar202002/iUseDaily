import type { Metadata } from "next";
import { site } from "../config/site";
import { tools } from "../config/tools";

export function absoluteUrl(path: string) { return new URL(path, site.origin).href; }

export function pageMetadata(path: string, title: string, description: string): Metadata {
  const url = absoluteUrl(path);
  const socialTitle = `${title} | ${site.name}`;
  const image = { url: "/iusedaily-brand.png", width: 952, height: 346, alt: "iUseDaily brand mark" };
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { type: "website", url, title: socialTitle, description, siteName: site.name, images: [image] },
    twitter: { card: "summary_large_image", title: socialTitle, description, images: [image.url] },
  };
}

export function catalogMetadata(path: string) {
  const tool = tools.find((entry) => entry.href === path);
  if (!tool) throw new Error(`No catalog entry for ${path}`);
  return pageMetadata(tool.href, `${tool.name} – Free Online Tool`, tool.description);
}

export function StructuredData({ data }: { data: object }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}

export function ToolStructuredData({ path }: { path: string }) {
  const tool = tools.find((entry) => entry.href === path);
  if (!tool) return null;
  return <StructuredData data={{
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: tool.name,
    description: tool.description,
    applicationCategory: "UtilitiesApplication",
    isAccessibleForFree: true,
    url: absoluteUrl(tool.href),
  }} />;
}
