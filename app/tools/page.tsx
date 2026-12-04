import { tools } from "@/app/config/tools";
import { pageMetadata, ToolCollectionStructuredData } from "@/app/lib/seo";
import ToolsDirectoryPage from "./tools-directory";

const page = { name: "Everyday Tools", href: "/tools" };
const description = "Browse free PDF, image, text, calculator, and everyday tools. Search by name or choose a category.";
export const metadata = pageMetadata(page.href, "All Free Everyday Tools", description);

export default function ToolsPage() {
  return <>
    <ToolCollectionStructuredData page={page} description={description} items={tools} />
    <ToolsDirectoryPage />
  </>;
}
