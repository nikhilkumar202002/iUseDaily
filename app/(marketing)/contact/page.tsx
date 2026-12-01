import Link from "next/link";
import { InfoPage, secondaryLink } from "@/app/components/home/launch-content";
import { getContactEmail } from "@/app/config/site";
import { pageMetadata } from "@/app/lib/seo";

export const metadata = pageMetadata("/contact", "Contact", "Contact information and help for iUseDaily Everyday Tools.");

export default function ContactPage() {
  const email = getContactEmail();
  const mailto = email ? `mailto:${encodeURIComponent(email).replace("%40", "@")}` : undefined;
  return (
    <InfoPage title="Contact" description={email ? "Get in touch about Everyday Tools, feedback, or an issue you encountered." : "A support email address has yet to be published."}>
      {mailto && <a href={mailto} className={`${secondaryLink} break-all`}>{email}</a>}
      <p className="text-sm leading-relaxed text-muted-foreground">
        The <Link href="/#faq-title" className="rounded font-medium text-primary underline focus-visible:outline-2 focus-visible:outline-primary dark:text-blue-300">frequently asked questions</Link> cover browser support, file processing, and product availability.
      </p>
    </InfoPage>
  );
}
