import { tools } from "@/app/config/tools";
import { absoluteUrl, pageMetadata, StructuredData } from "@/app/lib/seo";
import ToolsDirectoryPage from "./tools-directory";

export const metadata = pageMetadata("/tools", "All Free Everyday Tools",
  "Browse free PDF, image, text, calculator, and everyday tools. Search by name or choose a category.");

export default function ToolsPage() {
  return <>
    <StructuredData data={{
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: "Everyday Tools",
      url: absoluteUrl("/tools"),
      mainEntity: {
        "@type": "ItemList",
        itemListElement: tools.map(({ name, href }, position) => ({
          "@type": "ListItem", position: position + 1, name, url: absoluteUrl(href),
        })),
      },
    }} />
    <ToolsDirectoryPage />
  </>;
}
