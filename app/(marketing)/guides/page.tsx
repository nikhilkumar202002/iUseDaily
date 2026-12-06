import Link from "next/link";
import { ArrowRight, BookOpen } from "lucide-react";
import { secondaryLink, sectionWidth } from "@/app/components/home/launch-content";
import { guidePath, guides, readingTime } from "@/app/config/guides";
import { pageMetadata, ToolCollectionStructuredData } from "@/app/lib/seo";

const description = "Step-by-step guides to preparing PDFs and images, cleaning spreadsheets, creating business documents, working with JSON and JWTs, and calculating GST or EMI.";
export const metadata = pageMetadata("/guides", "Guides – PDF, Image, Data & Developer How-Tos", description);

const guideCategories = [...new Set(guides.map(({ category }) => category))];
const sectionId = (category: string) => category.toLowerCase().replaceAll(" ", "-");
const featured = guides.find(({ slug }) => slug === "compress-pdf-for-applications") ?? guides[0];

export default function GuidesPage() {
  return (
    <div className={`${sectionWidth} space-y-10 py-10 sm:space-y-14 sm:py-16`}>
      <ToolCollectionStructuredData page={{ name: "Educational guides", href: "/guides" }} description={description} items={guides.map(({ title, slug }) => ({ name: title, href: guidePath(slug) }))} />
      <header className="max-w-2xl">
        <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">Educational guides</h1>
        <p className="mt-4 text-lg leading-relaxed text-muted-foreground">{description}</p>
      </header>
      <section className="rounded-2xl border bg-surface-blue p-5 sm:p-8" aria-labelledby="featured-guide">
        <p className="flex items-center gap-2 text-sm font-semibold text-primary dark:text-blue-300"><BookOpen aria-hidden="true" className="size-4" /> Featured guide</p>
        <h2 id="featured-guide" className="mt-3 text-2xl font-semibold tracking-tight">{featured.title}</h2>
        <p className="mt-2 text-muted-foreground">{featured.description}</p>
        <Link className={secondaryLink} href={guidePath(featured.slug)}>Read the PDF compression guide <ArrowRight aria-hidden="true" className="size-4" /></Link>
      </section>
      <nav aria-label="Guide categories" className="flex flex-wrap gap-2">
        {guideCategories.map((category) => <a key={category} href={`#${sectionId(category)}`} className="inline-flex min-h-10 items-center rounded-lg border bg-card px-3 text-sm font-medium hover:bg-muted focus-visible:outline-2 focus-visible:outline-primary">{category}</a>)}
      </nav>
      {guideCategories.map((category) => (
        <section key={category} aria-labelledby={sectionId(category)}>
          <h2 id={sectionId(category)} className="scroll-mt-24 text-2xl font-semibold tracking-tight">{category}</h2>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {guides.filter((guide) => guide.category === category).map((guide) => (
              <li key={guide.slug}>
                <Link href={guidePath(guide.slug)} className="block h-full rounded-xl border bg-card p-4 hover:border-primary focus-visible:outline-2 focus-visible:outline-primary sm:p-5">
                  <span className="block font-semibold">{guide.title}</span>
                  <span className="mt-2 block text-sm leading-relaxed text-muted-foreground">{guide.description}</span>
                  <span className="mt-3 block text-xs text-muted-foreground">{readingTime(guide)} min read</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
