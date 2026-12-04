import Link from "next/link";
import { InfoPage, secondaryLink } from "@/app/components/home/launch-content";
import { pageMetadata } from "@/app/lib/seo";

const description = "How the current iUseDaily Everyday Tools handle your inputs and downloads.";
export const metadata = pageMetadata("/privacy", "Privacy & Tool Data", description);

export default function PrivacyPage() {
  return <InfoPage title="Privacy & tool data" description={description}>
    <div className="space-y-6">
      <section>
        <h2 className="font-semibold">Files, text, and other inputs</h2>
        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">The current PDF, image, text, calculator, and other tools process inputs in your browser. Files you select for processing are read locally. Tools that create files offer a download from your browser.</p>
      </section>
      <section>
        <h2 className="font-semibold">Search and preferences</h2>
        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">Submitted searches and category filters appear in the tools page URL and may be visible in your browser history. Search for a tool by name or task. Your browser stores your light or dark theme preference.</p>
      </section>
      <section>
        <h2 className="font-semibold">Using the site</h2>
        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">Your browser requests pages and supporting assets such as scripts and fonts. The site loads Google Tag Manager and uses Meta Pixel to send page-view events to Meta. These events can include the page URL.</p>
        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">Microsoft Clarity measures how visitors interact with the site through clicks, scrolling, and session recordings. The tool workspaces are marked for masking in Clarity recordings.</p>
      </section>
      <Link href="/contact" className={secondaryLink}>Contact iUseDaily</Link>
    </div>
  </InfoPage>;
}
