import Link from "next/link";
import { LegalPage, LegalSection, SupportEmail, legalLink } from "@/app/components/layout/legal-page";
import { pageMetadata } from "@/app/lib/seo";

const description = "Read the terms for using iUseDaily’s browser tools, website content and educational guides.";
export const metadata = pageMetadata("/terms", "Terms and Conditions", description);

export default function TermsPage() {
  return (
    <LegalPage title="Terms and Conditions" description={description}>
      <LegalSection title="Use of iUseDaily">
        <p>By using iUseDaily you agree to these terms. The site offers free browser-based utilities and educational content. Use it lawfully, with any permission or legal capacity required where you live. The site may change its tools, limits and availability as it develops.</p>
      </LegalSection>
      <LegalSection title="Acceptable use and your files">
        <p>Only process files, text and other material that you own or have permission to use. Respect other people’s privacy and intellectual property. Do not use the site to distribute malicious content, infringe rights, bypass access controls, disrupt service or overload the site.</p>
        <p>You retain any rights you have in the material you process. Using a tool does not transfer ownership of your content to iUseDaily. You are responsible for keeping backups and checking that an output suits its intended use.</p>
      </LegalSection>
      <LegalSection title="Site content and third-party services">
        <p>The iUseDaily brand, original guide content and site design are subject to applicable intellectual property rights. Third-party components and linked services may have their own terms. Advertising, where enabled, may link to third parties and does not constitute an endorsement.</p>
      </LegalSection>
      <LegalSection title="Tool limitations and availability">
        <p>Tools and guides are provided for general use. Output can depend on the input, browser and device. Availability can change for maintenance or other operational reasons. Review the <Link href="/disclaimer" className={legalLink}>Disclaimer</Link> before relying on calculated results or modified documents.</p>
        <p>To the extent permitted by applicable law, iUseDaily disclaims implied warranties and is not liable for indirect or consequential loss arising from use of the site. These terms do not limit rights or remedies that applicable law protects.</p>
      </LegalSection>
      <LegalSection title="Changes and contact">
        <p>We will update the date above when these terms change. See the <Link href="/privacy" className={legalLink}>Privacy Policy</Link> for data handling. For questions about the terms, email <SupportEmail />.</p>
      </LegalSection>
    </LegalPage>
  );
}
