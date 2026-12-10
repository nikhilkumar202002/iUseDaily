"use client";

import { useEffect } from "react";
import Link from "next/link";
import { LayoutGrid, Star } from "lucide-react";
import { ToolPageLayout, type ToolMetadata } from "@/app/components/tool-detail";
import { developerToolContent } from "@/app/config/developer-tool-content";
import { developerToolkitPath, developerTools } from "@/app/config/developer-tools";
import { tools } from "@/app/config/tools";
import { developerComponents } from "./components";
import { useDeveloperPrefs } from "./prefs";
import { ToolFrame, smallButton } from "./ui";

export function DeveloperToolPage({ id }: { id: string }) {
  const tool = developerTools.find((entry) => entry.id === id)!;
  const registered = tools.find((entry) => entry.id === id)!;
  const content = developerToolContent[id];
  const Component = developerComponents[id];
  const { prefs, toggleFavourite, recordVisit } = useDeveloperPrefs();
  const favourite = prefs.favourites.includes(id);
  useEffect(() => { recordVisit(id); }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  const metadata: ToolMetadata = {
    ...registered,
    heading: tool.name,
    categoryHref: "/categories/developer",
    badge: "",
    features: [],
    instructions: content.steps.map(([title, description], index) => ({ step: index + 1, title, description })),
    faqs: [
      ...content.faqs.map(([question, answer]) => ({ question, answer })),
      { question: "What can I try as a practical example?", answer: content.example },
      { question: "What limits should I check before using the result?", answer: content.limitation },
    ],
    privacyNote: "Your input is processed in this browser. It is not uploaded, saved or added to the page address.",
    relatedTools: tool.related.map((relatedId) => tools.find((entry) => entry.id === relatedId)).filter((entry) => entry !== undefined),
  };

  return (
    <ToolPageLayout
      tool={metadata}
      workspaceContent={
        <ToolFrame name={tool.name}>
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <button type="button" className={smallButton} aria-pressed={favourite} onClick={() => toggleFavourite(id)}>
              <Star aria-hidden="true" className={`size-3.5 ${favourite ? "fill-amber-400 text-amber-500" : ""}`} />
              {favourite ? "Favourite" : "Add to favourites"}
            </button>
            <Link href={developerToolkitPath} prefetch={false} className={smallButton}>
              <LayoutGrid aria-hidden="true" className="size-3.5" />Open in Developer Toolkit
            </Link>
          </div>
          <Component />
        </ToolFrame>
      }
    />
  );
}
