export const sectionWidth = "mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8";
export const launchButton = "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-[#2563eb] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1d4ed8] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary";
export const secondaryLink = "inline-flex min-h-11 items-center gap-2 rounded-lg text-sm font-semibold text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary dark:text-blue-300";

export function InfoPage({ title, description, children }: { title: string; description: string; children?: React.ReactNode }) {
  return <div className={`${sectionWidth} py-12 sm:py-16`}>
    <div className="max-w-2xl">
      <h1 className="text-3xl font-semibold tracking-tight sm:text-5xl">{title}</h1>
      <p className="mt-4 text-base leading-relaxed text-muted-foreground sm:text-lg">{description}</p>
      {children && <div className="mt-8">{children}</div>}
    </div>
  </div>;
}
