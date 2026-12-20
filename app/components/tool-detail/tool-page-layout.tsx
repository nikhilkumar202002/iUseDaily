"use client";

import React from "react";
import { ToolBreadcrumbs } from "./tool-breadcrumbs";
import { ToolPageHeader } from "./tool-page-header";
import { ToolWorkspace } from "./tool-workspace";
import { ToolInstructions } from "./tool-instructions";
import { ToolFAQ } from "./tool-faq";
import { RelatedTools } from "./related-tools";
import { categories } from "@/app/config/tools";
import type { ToolMetadata } from "./types";
import type { ToolLayout } from "./tool-layout-context";

interface ToolPageLayoutProps {
  tool: ToolMetadata;
  workspaceContent: React.ReactNode;
  sidebarContent?: React.ReactNode;
  resultContent?: React.ReactNode;
  /** "stacked" puts the upload on top and settings full width below it. */
  layout?: ToolLayout;
  compactWorkspace?: boolean;
}

export function ToolPageLayout({
  tool,
  workspaceContent,
  sidebarContent,
  resultContent,
  layout = "sidebar",
  compactWorkspace = false,
}: ToolPageLayoutProps) {
  const category = categories.find(({ id }) => id === tool.category);

  return (
    <div className="min-h-screen bg-background">
      <div className={`mx-auto max-w-7xl px-4 sm:px-6 sm:py-12 lg:px-8 ${compactWorkspace ? "py-4" : "py-8"}`}>
        {/* Breadcrumb Navigation */}
        <ToolBreadcrumbs
          items={[
            { label: "Tools", href: "/tools" },
            { label: category?.name ?? tool.category, href: category?.href },
            { label: tool.name },
          ]}
        />

        {/* Tool Header */}
        <ToolPageHeader
          icon={tool.icon}
          name={tool.heading ?? tool.name}
          description={tool.description}
          badge={tool.badge}
          compact={compactWorkspace}
        />

        {/* Main Workspace with optional configuration sidebar */}
        <ToolWorkspace sidebar={sidebarContent} layout={layout} compact={compactWorkspace}>
          {workspaceContent}
        </ToolWorkspace>
        {resultContent && <div className="mt-6" data-clarity-mask="True">{resultContent}</div>}

        {/* Tool Information & Instructions */}
        <ToolInstructions
          toolName={tool.name}
          instructions={tool.instructions}
          features={tool.features}
          privacyNote={tool.privacyNote}
        />

        {/* FAQ Section */}
        <ToolFAQ faqs={tool.faqs} />

        {/* Related Tools */}
        <RelatedTools
          currentToolId={tool.id}
          selectedTools={tool.relatedTools}
          category={tool.category}
          limit={4}
        />
      </div>
    </div>
  );
}

export default ToolPageLayout;
