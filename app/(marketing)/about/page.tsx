import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { InfoPage, secondaryLink } from "@/app/components/home/launch-content";
import { pageMetadata } from "@/app/lib/seo";

const description = "iUseDaily makes free browser tools for everyday work with PDFs, images, text, and calculations.";
export const metadata = pageMetadata("/about", "About iUseDaily", description);

export default function AboutPage() {
  return <InfoPage title="About iUseDaily" description={description}>
    <Image src="/iusedaily-brand.png" alt="iUseDaily brand mark" width={952} height={346} unoptimized
      className="h-auto w-full max-w-sm rounded-xl border" />
    <p className="mt-5 text-sm leading-relaxed text-muted-foreground">Everyday Tools are available now. Personal Life Organizer and AI Assistant are planned for future releases.</p>
    <Link href="/tools" className={`${secondaryLink} mt-2`}>Explore Free Tools <ArrowRight className="size-4" aria-hidden="true" /></Link>
  </InfoPage>;
}
