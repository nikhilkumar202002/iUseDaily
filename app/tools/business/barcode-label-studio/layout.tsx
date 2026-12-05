import type { ReactNode } from "react";
import { ToolEditorial } from "@/app/components/tool-detail/tool-editorial";
import { catalogMetadata, ToolStructuredData } from "@/app/lib/seo";

const path = "/tools/business/barcode-label-studio";
export const metadata = catalogMetadata(path);

export default function Layout({ children }: { children: ReactNode }) {
  return <><ToolStructuredData path={path} />{children}<ToolEditorial path={path} /></>;
}
