import Link from "next/link";
import { ArrowRight } from "lucide-react";

export const sectionWidth = "mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8";
export const launchButton = "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-[#2563eb] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1d4ed8] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary";
export const secondaryLink = "inline-flex min-h-11 items-center gap-2 rounded-lg text-sm font-semibold text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary dark:text-blue-300";

export function ComingSoon() {
  return <span className="inline-flex w-fit rounded-full border bg-surface-blue px-2.5 py-1 text-xs font-semibold text-primary dark:text-blue-300">Coming soon</span>;
}

export function EarlyAccess({ product }: { product: string }) {
  return (
    <section aria-labelledby="early-access" className="rounded-2xl border bg-card p-5 sm:flex sm:items-center sm:justify-between sm:gap-6 sm:p-7">
      <div>
        <h2 id="early-access" className="scroll-mt-24 text-xl font-semibold tracking-tight">Early access</h2>
        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">Early access for {product} is coming soon.</p>
      </div>
      <Link href="/tools" className={secondaryLink}>Explore Free Tools <ArrowRight className="size-4" aria-hidden="true" /></Link>
    </section>
  );
}

export function InfoPage({ title, description, children }: { title: string; description: string; children?: React.ReactNode }) {
  return <div className={`${sectionWidth} py-12 sm:py-16`}>
    <div className="max-w-2xl">
      <h1 className="text-3xl font-semibold tracking-tight sm:text-5xl">{title}</h1>
      <p className="mt-4 text-base leading-relaxed text-muted-foreground sm:text-lg">{description}</p>
      {children && <div className="mt-8">{children}</div>}
    </div>
  </div>;
}
