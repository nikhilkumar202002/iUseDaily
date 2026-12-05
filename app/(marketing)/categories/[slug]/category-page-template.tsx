import Link from "next/link";
import type { CSSProperties } from "react";
import {
  ArrowDown, ArrowRight, ArrowUpRight, BookOpen, Check, ChevronDown, ChevronRight,
  CircleCheck, Download, Laptop, ListChecks, MousePointer2, ShieldCheck,
} from "lucide-react";
import { PublicLink } from "@/app/components/layout/public-link";
import { sectionWidth } from "@/app/components/home/launch-content";
import { categoryContent, categoryThemes } from "./category-content";
import { guidePath, guides, readingTime } from "@/app/config/guides";
import { categories, tools } from "@/app/config/tools";
import { BreadcrumbStructuredData, ToolCollectionStructuredData } from "@/app/lib/seo";
import { CategoryDirectory } from "./category-directory";
import { CategoryIllustration } from "./category-illustration";

export const toolCategories = categories.filter((category) => category.id !== "all");
type Category = (typeof toolCategories)[number];
type Theme = (typeof categoryThemes)[Category["id"]];

const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";
const title = "text-2xl font-semibold tracking-tight sm:text-3xl";
const card = `rounded-2xl border bg-card transition-colors hover:border-[var(--category-line)] motion-reduce:transition-none ${focus}`;
const iconTile = "grid size-11 shrink-0 place-items-center rounded-xl bg-[var(--category-tint)] text-[color:var(--category-ink)]";
const action = "inline-flex items-center gap-1.5 text-sm font-semibold text-primary dark:text-blue-300";
const themed = "[--category-ink:var(--category-ink-light)] [--category-line:var(--category-line-light)] [--category-paper:#fff] [--category-tint:var(--category-tint-light)] dark:[--category-ink:var(--category-ink-dark)] dark:[--category-line:var(--category-line-dark)] dark:[--category-paper:#111827] dark:[--category-tint:var(--category-tint-dark)]";
const workflowIcons = [MousePointer2, ListChecks, CircleCheck, Download];

function themeStyle(theme: Theme): CSSProperties {
  return {
    "--category-accent": theme.accent,
    "--category-tint-light": theme.tint,
    "--category-ink-light": theme.ink,
    "--category-line-light": theme.line,
    "--category-tint-dark": theme.darkTint,
    "--category-ink-dark": theme.darkInk,
    "--category-line-dark": theme.darkLine,
  } as CSSProperties;
}

export function CategoryPageTemplate({ category }: { category: Category }) {
  const content = categoryContent[category.id];
  const theme = categoryThemes[category.id];
  const CategoryIcon = theme.icon;
  const directory = tools.filter(({ category: id }) => id === category.id);
  const relatedGuides = guides
    .map((guide) => ({ guide, related: guide.tools.filter((href) => directory.some((tool) => tool.href === href)).length }))
    .filter(({ related }) => related > 0)
    .sort((a, b) => b.related / b.guide.tools.length - a.related / a.guide.tools.length || b.related - a.related)
    .slice(0, 3);

  const entries = directory.map(({ id, icon: Icon, name, description, href }) => ({
    id,
    searchText: `${name} ${description}`.toLowerCase(),
    card: (
      <Link href={href} prefetch={false} className={`${card} group flex h-full flex-col p-4 hover:shadow-sm sm:p-5`}>
        <div className="flex min-w-0 items-start gap-3">
          <span className={iconTile}><Icon aria-hidden="true" className="size-5" /></span>
          <div className="min-w-0 flex-1">
            <h3 className="text-base font-semibold tracking-tight sm:text-lg">{name}</h3>
            <p className="mt-0.5 text-sm leading-relaxed text-muted-foreground">{description}</p>
          </div>
        </div>
        <span className={`${action} mt-auto pt-3.5`}>Use tool <ArrowUpRight aria-hidden="true" className="size-4" /></span>
      </Link>
    ),
  }));

  return (
    <div className={`${sectionWidth} ${themed} pb-12 sm:pb-16`} style={themeStyle(theme)}>
      <ToolCollectionStructuredData page={category} description={content.description} items={directory} />
      <BreadcrumbStructuredData items={[{ name: "Home", href: "/" }, { name: "Categories", href: "/categories" }, category]} />
      <nav aria-label="Breadcrumb" className="py-3 sm:py-4">
        <ol role="list" className="flex flex-wrap items-center gap-x-1.5 text-sm text-muted-foreground sm:gap-x-2">
          <li><PublicLink href="/" prefetch={false} className={`flex min-h-9 items-center rounded-sm hover:text-foreground hover:underline ${focus}`}>Home</PublicLink></li>
          <li className="flex items-center gap-x-1.5 sm:gap-x-2">
            <ChevronRight aria-hidden="true" className="size-3.5" />
            <Link href="/categories" className={`flex min-h-9 items-center rounded-sm hover:text-foreground hover:underline ${focus}`}>Categories</Link>
          </li>
          <li className="flex items-center gap-x-1.5 font-medium text-foreground sm:gap-x-2" aria-current="page"><ChevronRight aria-hidden="true" className="size-3.5 text-muted-foreground" />{category.name}</li>
        </ol>
      </nav>

      <header className="relative overflow-hidden rounded-3xl border border-[var(--category-line)] bg-[var(--category-tint)] px-5 py-6 sm:px-8 sm:py-9 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(250px,0.55fr)] lg:items-center lg:gap-5 lg:px-10 lg:py-9">
        <div className="relative z-10">
          <p className="flex items-center gap-2 text-xs font-semibold tracking-[0.08em] text-[color:var(--category-ink)] uppercase">
            <CategoryIcon aria-hidden="true" className="size-4 shrink-0" />{content.eyebrow}
          </p>
          <h1 className="mt-3 max-w-2xl text-[clamp(2rem,7vw,3.6rem)] leading-[1.08] font-semibold tracking-[-0.045em] text-balance">{content.title}</h1>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-lg">{content.description}</p>
          <ul role="list" className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-medium text-foreground sm:text-sm">
            <li className="inline-flex items-center gap-1.5"><Check aria-hidden="true" className="size-4 text-[color:var(--category-ink)]" /> Free to use</li>
            <li className="inline-flex items-center gap-1.5"><Check aria-hidden="true" className="size-4 text-[color:var(--category-ink)]" /> No installation</li>
            <li className="inline-flex items-center gap-1.5"><Laptop aria-hidden="true" className="size-4 text-[color:var(--category-ink)]" /> Browser-based processing</li>
          </ul>
          <a href="#category-directory" className={`mt-5 inline-flex min-h-11 items-center gap-2 rounded-xl border border-[var(--category-line)] bg-card px-3.5 text-sm font-semibold text-foreground hover:bg-background ${focus}`}>
            Explore {directory.length} tools <ArrowDown className="size-4 text-[color:var(--category-ink)]" aria-hidden="true" />
          </a>
        </div>
        <div className="hidden lg:block"><CategoryIllustration category={category.id} /></div>
      </header>

      <div className="mt-7 space-y-10 sm:mt-9 sm:space-y-13">
        <CategoryDirectory key={category.id} categoryName={category.name} entries={entries} />

        <section aria-labelledby="category-overview" className="grid gap-3 border-t pt-7 sm:pt-9 lg:grid-cols-[minmax(0,0.65fr)_minmax(0,1fr)] lg:gap-12">
          <h2 id="category-overview" className={`${title} max-w-md text-balance`}>{content.overviewTitle}</h2>
          <div className="max-w-prose space-y-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
            {content.overview.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
          </div>
        </section>

        <section aria-labelledby="category-uses">
          <h2 id="category-uses" className={title}>Practical use cases</h2>
          <ul role="list" className="mt-4 grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
            {content.uses.map(({ icon: Icon, title, description, tool }) => {
              const linkedTool = directory.find(({ href }) => href === tool);
              if (!linkedTool) throw new Error(`Missing category tool for use case ${tool}`);
              return (
                <li key={title} className="rounded-2xl border bg-muted p-4 sm:p-5">
                  <Icon aria-hidden="true" className="size-5 text-[color:var(--category-ink)]" />
                  <h3 className="mt-3 font-semibold">{title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{description}</p>
                  <Link href={linkedTool.href} prefetch={false} className={`${action} ${focus} mt-1 min-h-10 rounded-sm hover:underline`}>{linkedTool.name}<ChevronRight aria-hidden="true" className="size-4" /></Link>
                </li>
              );
            })}
          </ul>
        </section>

        <section aria-labelledby="category-workflow" className="rounded-3xl border bg-card p-5 sm:p-7">
          <h2 id="category-workflow" className={title}>How it works</h2>
          <ol role="list" className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
            {content.steps.map(([name, description], index) => {
              const Icon = workflowIcons[index];
              return (
                <li key={name} className="relative border-t pt-4">
                  <div className="mb-3 flex items-center justify-between">
                    <span className="text-xs font-semibold text-[color:var(--category-ink)]">Step {index + 1}</span>
                    <Icon aria-hidden="true" className="size-5 text-[color:var(--category-ink)]" />
                  </div>
                  <h3 className="font-semibold">{name}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{description}</p>
                </li>
              );
            })}
          </ol>
        </section>

        <section aria-labelledby="category-privacy" className="flex flex-col items-start gap-3 rounded-2xl border border-[var(--category-line)] bg-[var(--category-tint)] p-5 sm:flex-row sm:gap-4 sm:p-6">
          <span className="grid size-11 shrink-0 place-items-center rounded-xl border border-[var(--category-line)] bg-card text-[color:var(--category-ink)]"><ShieldCheck aria-hidden="true" className="size-5" /></span>
          <div className="min-w-0">
            <h2 id="category-privacy" className="text-xl font-semibold tracking-tight">Privacy and processing</h2>
            <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground">{content.privacy}</p>
            <Link href="/privacy" className={`${action} ${focus} mt-1 min-h-10 rounded-sm hover:underline`}>Read our Privacy Policy <ArrowRight aria-hidden="true" className="size-4" /></Link>
          </div>
        </section>

        {relatedGuides.length > 0 && (
          <section aria-labelledby="category-guides">
            <div className="flex flex-wrap items-center justify-between gap-x-4">
              <h2 id="category-guides" className={title}>Related guides</h2>
              <Link href="/guides" className={`${action} ${focus} min-h-11 rounded-sm hover:underline`}>View all guides <ArrowRight aria-hidden="true" className="size-4" /></Link>
            </div>
            <ul role="list" className="mt-4 grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
              {relatedGuides.map(({ guide }) => (
                <li key={guide.slug}>
                  <Link href={guidePath(guide.slug)} prefetch={false} className={`${card} flex h-full flex-col p-4 sm:p-5`}>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-muted-foreground">
                      <BookOpen aria-hidden="true" className="size-4 shrink-0 text-[color:var(--category-ink)]" />
                      <span>{guide.category}</span><span aria-hidden="true">·</span><span>{readingTime(guide)} min read</span>
                    </div>
                    <h3 className="mt-3 font-semibold">{guide.title}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{guide.description}</p>
                    <span className={`${action} mt-auto pt-3.5`}>Read guide <ArrowUpRight aria-hidden="true" className="size-4" /></span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section aria-labelledby="category-faq" className="grid items-start gap-4 lg:grid-cols-[minmax(0,0.65fr)_minmax(0,1fr)] lg:gap-12">
          <h2 id="category-faq" className={title}>Frequently asked questions</h2>
          <div className="divide-y rounded-2xl border bg-card">
            {content.faqs.map(([question, answer]) => (
              <details key={question} className="group px-4 sm:px-5">
                <summary className={`flex min-h-13 cursor-pointer list-none items-center justify-between gap-3 rounded-md py-3 font-semibold [&::-webkit-details-marker]:hidden ${focus}`}>
                  {question}
                  <ChevronDown aria-hidden="true" className="size-4 shrink-0 text-muted-foreground group-open:rotate-180" />
                </summary>
                <p className="pb-4 text-sm leading-relaxed text-muted-foreground">{answer}</p>
              </details>
            ))}
          </div>
        </section>

        <section aria-labelledby="category-explore" className="border-t pt-7 sm:pt-9">
          <h2 id="category-explore" className={title}>Explore other categories</h2>
          <ul role="list" className="mt-4 grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4">
            {toolCategories.filter(({ id }) => id !== category.id).map(({ id, name, href }) => {
              const otherTheme = categoryThemes[id];
              const Icon = otherTheme.icon;
              const count = tools.filter(({ category }) => category === id).length;
              return (
                <li key={id} className={themed} style={themeStyle(otherTheme)}>
                  <Link href={href} className={`${card} flex h-full flex-col p-4`}>
                    <div className="flex items-center justify-between gap-3">
                      <span className={iconTile}><Icon aria-hidden="true" className="size-5" /></span>
                      <ArrowUpRight aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
                    </div>
                    <h3 className="mt-3 font-semibold">{name}</h3>
                    <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{categoryContent[id].description}</p>
                    <span className="mt-auto pt-3 text-xs font-semibold text-[color:var(--category-ink)]">{count} tools</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </div>
  );
}
