import Link from "next/link";
import { notFound } from "next/navigation";
import { sectionWidth } from "@/app/components/home/launch-content";
import { FaqList } from "@/app/components/layout/faq-list";
import { guidePath, guides, readingTime } from "@/app/config/guides";
import { site } from "@/app/config/site";
import { tools } from "@/app/config/tools";
import { absoluteUrl, BreadcrumbStructuredData, pageMetadata, StructuredData } from "@/app/lib/seo";

type Props = { params: Promise<{ slug: string }> };
const link = "rounded-sm text-primary underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary dark:text-blue-300";
const format = new Intl.DateTimeFormat("en", { dateStyle: "long", timeZone: "UTC" });

export function generateStaticParams() {
  return guides.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const guide = guides.find((entry) => entry.slug === slug);
  if (!guide) notFound();
  const metadata = pageMetadata(guidePath(slug), guide.seoTitle ?? guide.title, guide.description);
  return {
    ...metadata,
    openGraph: { ...metadata.openGraph, type: "article" as const, publishedTime: guide.published, modifiedTime: guide.updated ?? guide.published },
  };
}

export default async function GuidePage({ params }: Props) {
  const { slug } = await params;
  const guide = guides.find((entry) => entry.slug === slug);
  if (!guide) notFound();

  const relatedArticles = guides
    .filter((entry) => entry.slug !== slug)
    .map((entry) => ({ entry, sharedTools: entry.tools.filter((href) => guide.tools.includes(href)).length }))
    .filter(({ entry, sharedTools }) => sharedTools > 0 || entry.category === guide.category)
    .sort((a, b) => b.sharedTools - a.sharedTools)
    .slice(0, 3)
    .map(({ entry }) => entry);
  const relatedTools = guide.tools.flatMap((href) => tools.find((tool) => tool.href === href) ?? []);
  const modified = guide.updated ?? guide.published;
  const breadcrumbs = [{ name: "Guides", href: "/guides" }, { name: guide.title, href: guidePath(slug) }];

  return (
    <div className={`${sectionWidth} py-10 sm:py-16`}>
      <BreadcrumbStructuredData items={breadcrumbs} />
      <StructuredData data={{
        "@context": "https://schema.org",
        "@type": "Article",
        headline: guide.title,
        description: guide.description,
        articleSection: guide.category,
        datePublished: guide.published,
        dateModified: modified,
        mainEntityOfPage: absoluteUrl(guidePath(slug)),
        author: { "@type": "Organization", name: site.name, url: absoluteUrl("/about") },
        publisher: { "@id": absoluteUrl("/#organization"), "@type": "Organization", name: site.name },
      }} />
      <article className="mx-auto max-w-3xl">
        <nav aria-label="Breadcrumb" className="mb-5 flex flex-wrap gap-2 text-sm text-muted-foreground">
          <Link href="/guides" className={link}>Guides</Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page">{guide.title}</span>
        </nav>
        <header>
          <p className="text-sm font-semibold text-primary dark:text-blue-300">{guide.category}</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-5xl">{guide.title}</h1>
          <p className="mt-4 text-lg leading-relaxed text-muted-foreground">{guide.description}</p>
          <p className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-sm text-muted-foreground">
            <span>By {site.name}</span>
            <span>Published <time dateTime={guide.published}>{format.format(new Date(guide.published))}</time></span>
            <span>Updated <time dateTime={modified}>{format.format(new Date(modified))}</time></span>
            <span>{readingTime(guide)} min read</span>
          </p>
        </header>
        <nav aria-label="On this page" className="mt-7 rounded-xl border bg-muted p-4 sm:p-5">
          <h2 className="font-semibold">On this page</h2>
          <ul className="mt-2 space-y-2 text-sm">
            {guide.sections.map(({ title }, index) => <li key={title}><a className={link} href={`#section-${index + 1}`}>{title}</a></li>)}
            {guide.faqs && <li><a className={link} href="#guide-faqs">Frequently asked questions</a></li>}
          </ul>
        </nav>
        <div className="mt-8 space-y-7">
          {guide.sections.map(({ title, body, list, ordered, links }, index) => {
            const List = ordered ? "ol" : "ul";
            return (
              <section key={title} className="space-y-3">
                <h2 id={`section-${index + 1}`} className="scroll-mt-24 text-2xl font-semibold tracking-tight">{title}</h2>
                {body.map((paragraph) => <p key={paragraph} className="leading-relaxed text-muted-foreground">{paragraph}</p>)}
                {list && (
                  <List className={`space-y-2 pl-6 leading-relaxed text-muted-foreground ${ordered ? "list-decimal" : "list-disc"}`}>
                    {list.map((item) => <li key={item}>{item}</li>)}
                  </List>
                )}
                {links && <ul className="space-y-2">
                  {links.map(({ title, href }) => <li key={href}><Link className={link} href={href}>{title}</Link></li>)}
                </ul>}
              </section>
            );
          })}
          {guide.faqs && (
            <section aria-labelledby="guide-faqs" className="space-y-4">
              <h2 id="guide-faqs" className="scroll-mt-24 text-2xl font-semibold tracking-tight">Frequently asked questions</h2>
              <FaqList entries={guide.faqs.map(([question, answer]) => ({ question, answer }))} />
            </section>
          )}
          {guide.sources && <section>
            <h2 className="text-xl font-semibold">Sources</h2>
            <ul className="mt-2 space-y-2">{guide.sources.map(({ title, href }) => <li key={href}><a href={href} className={link}>{title}</a></li>)}</ul>
          </section>}
        </div>
        <div className="mt-9 grid gap-6 border-t pt-6 sm:grid-cols-2">
          <section>
            <h2 className="text-xl font-semibold">Try these tools</h2>
            <ul className="mt-2 space-y-2">{relatedTools.map(({ name, href }) => <li key={href}><Link className={link} href={href}>{name}</Link></li>)}</ul>
          </section>
          {relatedArticles.length > 0 && <section>
            <h2 className="text-xl font-semibold">Related guides</h2>
            <ul className="mt-2 space-y-2">{relatedArticles.map(({ title, slug }) => <li key={slug}><Link className={link} href={guidePath(slug)}>{title}</Link></li>)}</ul>
          </section>}
        </div>
      </article>
    </div>
  );
}
