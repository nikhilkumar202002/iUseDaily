import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { InfoPage, secondaryLink } from "@/app/components/home/launch-content";
import { BrandLogo } from "@/app/components/layout/brand-logo";
import { pageMetadata } from "@/app/lib/seo";

const description = "iUseDaily makes free browser tools for everyday work with PDFs, images, text, and calculations.";
export const metadata = pageMetadata("/about", "About iUseDaily", description);

export default function AboutPage() {
  return <InfoPage title="About iUseDaily" description={description}>
    <BrandLogo alt="iUseDaily" className="w-full max-w-sm" sizes="(max-width: 415px) calc(100vw - 32px), 384px" />
    <p className="mt-5 text-sm leading-relaxed text-muted-foreground">Everyday Tools are available now. Personal Life Organizer and AI Assistant are planned for future releases.</p>
    <Link href="/tools" className={`${secondaryLink} mt-2`}>Explore Free Tools <ArrowRight className="size-4" aria-hidden="true" /></Link>
  </InfoPage>;
}
