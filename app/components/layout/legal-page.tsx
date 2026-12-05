import type { ReactNode } from "react";
import { InfoPage } from "@/app/components/home/launch-content";
import { site } from "@/app/config/site";

export const policyDate = "2026-12-05";
export const legalLink = "rounded-sm text-primary underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary dark:text-blue-300";

export function LegalPage({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  return (
    <InfoPage title={title} description={description}>
      <p className="text-sm text-muted-foreground">
        Effective and last updated <time dateTime={policyDate}>5 December 2026</time>.
      </p>
      <div className="mt-6 space-y-6 leading-relaxed text-muted-foreground">{children}</div>
    </InfoPage>
  );
}

export function LegalSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-2">
      <h2 className="text-xl font-semibold tracking-tight text-foreground">{title}</h2>
      {children}
    </section>
  );
}

export function SupportEmail() {
  return <a className={legalLink} href={site.contactEmailHref}>{site.contactEmail}</a>;
}
