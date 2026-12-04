import { tools } from "@/app/config/tools";
import { pageMetadata, ToolCollectionStructuredData } from "@/app/lib/seo";
import ToolsDirectoryPage from "./tools-directory";

const page = { name: "Everyday Tools", href: "/tools" };
const description = "Find free tools to compress PDFs, convert images, compare text, generate QR codes, and calculate GST or loan payments.";
export const metadata = pageMetadata(page.href, "All Free Tools – PDF, Images, Text & Calculators", description);

export default function ToolsPage() {
  return <>
    <ToolCollectionStructuredData page={page} description={description} items={tools} />
    <ToolsDirectoryPage />
  </>;
}
