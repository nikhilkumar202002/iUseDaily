import { ArrowUpRight, Bug, Handshake, LifeBuoy, Lightbulb, Mail, ShieldCheck } from "lucide-react";
import { sectionWidth } from "@/app/components/home/launch-content";
import { site } from "@/app/config/site";
import { pageMetadata } from "@/app/lib/seo";

import { CopyEmail } from "./copy-email";

export const metadata = pageMetadata("/contact", "Contact Us", "Contact iUseDaily for support, feature requests, feedback, and business enquiries.");

const supportTopics = [
  { icon: LifeBuoy, label: "Technical support and tool-related issues" },
  { icon: Lightbulb, label: "Feature requests and suggestions" },
  { icon: Bug, label: "Bug reports and feedback" },
  { icon: Handshake, label: "Business and partnership enquiries" },
  { icon: ShieldCheck, label: "Privacy and data-related concerns" },
];

export default function ContactPage() {
  return (
    <div className="bg-linear-to-b from-surface-blue/70 to-background to-72%">
      <div className={`${sectionWidth} py-10 sm:py-16 lg:py-20`}>
        <header className="mx-auto max-w-xl text-center">
          <h1 className="text-4xl font-semibold tracking-tight sm:text-6xl">Contact Us</h1>
          <p className="mt-4 text-xl font-medium sm:text-2xl">We&apos;re here to help!</p>
          <p className="mx-auto mt-3 max-w-lg leading-relaxed text-muted-foreground sm:text-lg">
            Have a question, feature request, technical issue or feedback about iUseDaily? We&apos;d love to hear from you.
          </p>
        </header>

        <div className="mx-auto mt-8 grid max-w-5xl gap-4 sm:mt-10 sm:gap-5 lg:grid-cols-[0.9fr_1.1fr]">
          <section aria-labelledby="contact-email" className="relative isolate flex min-w-0 flex-col justify-center overflow-hidden rounded-2xl bg-linear-to-br from-blue-950 via-blue-900 to-blue-700 p-5 text-white shadow-sm sm:p-8">
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(circle_at_90%_0%,#60a5fa66,transparent_58%)]" />
            <Mail aria-hidden="true" className="pointer-events-none absolute -right-8 -bottom-14 -z-10 size-64 -rotate-12 text-blue-200/10" strokeWidth={1} />
            <span className="grid size-12 place-items-center rounded-xl bg-white/10 ring-1 ring-white/25 ring-inset">
              <Mail aria-hidden="true" className="size-6" />
            </span>
            <h2 id="contact-email" className="mt-5 max-w-xs text-2xl font-semibold tracking-tight sm:text-3xl">
              General Enquiries &amp; Support
            </h2>
            <a href={site.contactEmailHref} className="group mt-5 inline-flex min-h-12 w-fit max-w-full items-center gap-3 rounded-xl bg-white px-3.5 py-2.5 text-sm font-semibold break-all text-blue-950 transition-colors hover:bg-blue-50 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white sm:px-4 sm:text-base">
              <span><span className="sr-only">Email </span>{site.contactEmail}</span>
              <ArrowUpRight aria-hidden="true" className="size-4 shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 motion-reduce:transition-none" />
            </a>
            <CopyEmail email={site.contactEmail} />
          </section>

          <section aria-labelledby="contact-topics" className="min-w-0 rounded-2xl border bg-card p-5 shadow-sm sm:px-8 sm:py-6">
            <h2 id="contact-topics" className="text-xl font-semibold tracking-tight sm:text-2xl">How can we help you?</h2>
            <ul role="list" className="mt-2 divide-y divide-border">
              {supportTopics.map(({ icon: Icon, label }) => (
                <li key={label} className="flex items-center gap-3 py-2 text-sm font-medium sm:text-base">
                  <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-surface-blue text-primary dark:text-blue-300">
                    <Icon aria-hidden="true" className="size-4.5" />
                  </span>
                  {label}
                </li>
              ))}
            </ul>
          </section>
        </div>

        <section aria-labelledby="report-issue" className="mx-auto mt-6 max-w-5xl rounded-2xl border bg-card p-5 sm:p-6">
          <h2 id="report-issue" className="text-lg font-semibold">Reporting a technical issue</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            Include the tool name, browser and device, what you expected, and the steps that reproduce the issue. If an error appeared, remove any private details before sharing it. Please leave out confidential documents, passwords and other sensitive information.
          </p>
        </section>

        <div className="mx-auto mt-8 max-w-2xl space-y-2 text-center text-sm leading-relaxed text-muted-foreground sm:mt-10 sm:text-base">
          <p>At iUseDaily, we&apos;re committed to making everyday digital tasks simpler, faster and more accessible for everyone.</p>
          <p className="font-medium text-foreground">Thank you for being part of our journey.</p>
        </div>
      </div>
    </div>
  );
}
