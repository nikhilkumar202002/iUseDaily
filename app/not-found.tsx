import { PublicLink as Link } from "@/app/components/layout/public-link";
import { ArrowRight } from "lucide-react";
import { launchButton, secondaryLink, sectionWidth } from "@/app/components/home/launch-content";
import { PublicLayout } from "@/app/components/layout/public-layout";

export default function NotFound() {
  return (
    <PublicLayout>
      <div className={`${sectionWidth} py-14 sm:py-20`}>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-5xl">Page not found</h1>
        <p className="mt-4 max-w-lg text-muted-foreground">
          This page may have moved. Browse the tools directory to find what you need.
        </p>
        <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2">
          <Link href="/tools" className={launchButton}>Browse tools <ArrowRight aria-hidden="true" className="size-4" /></Link>
          <Link href="/" className={secondaryLink}>Go to homepage</Link>
        </div>
      </div>
    </PublicLayout>
  );
}
