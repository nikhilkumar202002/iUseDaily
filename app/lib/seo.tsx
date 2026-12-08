import type { Metadata } from "next";
import { indiaLocale, site } from "../config/site";
import { categories, tools, type Tool } from "../config/tools";

type Region = typeof indiaLocale;
type LinkItem = { name: string; href: string };

export function absoluteUrl(path: string) { return new URL(path, site.origin).href; }

const websiteId = absoluteUrl("/#website");
const organizationId = absoluteUrl("/#organization");
const brandImage = { url: absoluteUrl("/main-logo.webp"), width: 1200, height: 250, alt: "iUseDaily logo" };

export function pageMetadata(path: string, title: string, description: string, region?: Region): Metadata {
  const url = absoluteUrl(path);
  const socialTitle = `${title} | ${site.name}`;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      url,
      title: socialTitle,
      description,
      siteName: site.name,
      images: [brandImage],
      ...(region && { locale: region.openGraph }),
    },
    twitter: { card: "summary_large_image", title: socialTitle, description, images: [{ url: brandImage.url, alt: brandImage.alt }] },
  };
}

function toolRegion(tool: Tool) {
  return tool.seo?.locale === indiaLocale.language ? indiaLocale : undefined;
}

export function catalogMetadata(path: string) {
  const tool = tools.find((entry) => entry.href === path);
  if (!tool) throw new Error(`No catalog entry for ${path}`);
  return pageMetadata(tool.href, tool.seo?.title ?? `${tool.name} – Free Online Tool`, tool.seo?.description ?? tool.description, toolRegion(tool));
}

export function StructuredData({ data }: { data: object }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}

export function SiteStructuredData() {
  return <StructuredData data={{
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": organizationId,
        name: site.name,
        url: absoluteUrl("/"),
        logo: absoluteUrl("/favicon.png"),
        email: site.contactEmail,
      },
      {
        "@type": "WebSite",
        "@id": websiteId,
        name: site.name,
        url: absoluteUrl("/"),
        description: site.description,
        inLanguage: site.language,
        publisher: { "@id": organizationId },
      },
    ],
  }} />;
}

function listItems(items: readonly LinkItem[], itemField: "item" | "url") {
  return items.map(({ name, href }, index) => ({
    "@type": "ListItem",
    position: index + 1,
    name,
    [itemField]: absoluteUrl(href),
  }));
}

export function BreadcrumbStructuredData({ items }: { items: readonly LinkItem[] }) {
  return <StructuredData data={{
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: listItems(items, "item"),
  }} />;
}

export function ToolCollectionStructuredData({ page, description, items, region }: {
  page: LinkItem;
  description: string;
  items: readonly LinkItem[];
  region?: Region;
}) {
  return <StructuredData data={{
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: page.name,
    url: absoluteUrl(page.href),
    description,
    inLanguage: region?.language ?? site.language,
    isPartOf: { "@id": websiteId },
    ...(region && { spatialCoverage: { "@type": "Country", name: region.country } }),
    mainEntity: { "@type": "ItemList", itemListElement: listItems(items, "url") },
  }} />;
}

export function ToolStructuredData({ path }: { path: string }) {
  const tool = tools.find((entry) => entry.href === path);
  if (!tool) return null;
  const region = toolRegion(tool);
  const category = categories.find(({ id }) => id === tool.category);
  return <>
    <StructuredData data={{
      "@context": "https://schema.org",
      "@type": "WebApplication",
      name: tool.name,
      description: tool.description,
      applicationCategory: "UtilitiesApplication",
      audience: tool.seo?.audience ? { "@type": "Audience", audienceType: tool.seo.audience } : undefined,
      featureList: tool.seo?.features,
      isAccessibleForFree: true,
      inLanguage: region?.language ?? site.language,
      url: absoluteUrl(tool.href),
      isPartOf: { "@id": websiteId },
      publisher: { "@id": organizationId },
      ...(region && { spatialCoverage: { "@type": "Country", name: region.country } }),
    }} />
    <BreadcrumbStructuredData items={[
      { name: "Tools", href: "/tools" },
      { name: category?.name ?? tool.category, href: category?.href ?? "/categories" },
      tool,
    ]} />
  </>;
}
