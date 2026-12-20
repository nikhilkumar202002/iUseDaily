import { tools } from "@/app/config/tools";
import { pageMetadata, ToolCollectionStructuredData } from "@/app/lib/seo";
import ToolsDirectoryPage from "./tools-directory";

const page = { name: "All Tools", href: "/tools" };
const description = "Browse all free online tools for PDFs, images, text, code and spreadsheets. Find web utilities for QR codes, GST, loan payments and business documents.";
export const metadata = pageMetadata(page.href, "Browse All Free Online Tools by Category", description);

export default function ToolsPage() {
  return <>
    <ToolCollectionStructuredData page={page} description={description} items={tools} />
    <ToolsDirectoryPage />
  </>;
}
