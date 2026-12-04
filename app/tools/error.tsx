"use client";

import Link from "next/link";
import { launchButton, secondaryLink, sectionWidth } from "@/app/components/home/launch-content";

export default function ToolsError({ retry }: { retry: () => void }) {
  return (
    <section aria-labelledby="tool-error-title" className={`${sectionWidth} py-14 sm:py-20`}>
      <h1 id="tool-error-title" className="text-3xl font-semibold tracking-tight">This tool couldn’t load</h1>
      <p className="mt-3 text-muted-foreground">Try again or choose another tool from the directory.</p>
      <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2">
        <button type="button" onClick={retry} className={launchButton}>Try again</button>
        <Link href="/tools" className={secondaryLink}>Browse tools</Link>
      </div>
    </section>
  );
}
