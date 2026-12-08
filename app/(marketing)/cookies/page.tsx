import Link from "next/link";
import { AnalyticsPreferences } from "@/app/components/layout/analytics-consent";
import { measurementReady } from "@/app/config/analytics";
import { LegalPage, LegalSection, SupportEmail, legalLink } from "@/app/components/layout/legal-page";
import { pageMetadata } from "@/app/lib/seo";

const description = "Understand browser storage, hosting security, advertising verification and cookie choices on iUseDaily.";
export const metadata = pageMetadata("/cookies", "Cookie Policy", description);

export default function CookiePolicy() {
  return (
    <LegalPage title="Cookie Policy" description={description}>
      <LegalSection title="Cookies and browser storage">
        <p>Cookies are small pieces of information that a browser stores for a site or service. Local storage is a separate browser feature that can remember settings between visits. iUseDaily stores your theme preference in local storage. If you choose to save them, the Data Cleaner, Business Document Generator and Barcode &amp; Label Studio also keep cleaning presets, company profiles, document drafts or label presets in local storage on your device. The developer tools remember your favourite tools, recently used tool names and editor display settings in local storage. They never store the code, JSON, tokens, keys or other content you enter. These items are not sent to iUseDaily. The public tools require no sign-in or account cookie.</p>
      </LegalSection>
      <LegalSection title="Website delivery and security">
        <p>Cloudflare delivers the site. Security features, where applied, can use cookies or similar signals to check whether a browser can access the site. The technologies involved depend on the security features and challenges used for the request.</p>
      </LegalSection>
      <LegalSection title="Analytics and advertising">
        <p>Optional measurement is off by default. When measurement is available, Google Tag Manager loads only with analytics consent. Use Cookie Preferences on any public page to save or withdraw your choices. Where Google Privacy &amp; Messaging manages consent, its message handles the applicable choices. A locally saved advertising preference does not change Google’s consent record. The homepage makes a separate Google AdSense verification request. There are no site-managed advertising placements. If ads are activated, Google and other vendors may use cookies or similar technologies as described in the <Link href="/privacy" className={legalLink}>Privacy Policy</Link>.</p>
      </LegalSection>
      <div id="cookie-preferences" tabIndex={-1} className="scroll-mt-24">
        <LegalSection title="Cookie Preferences">
          <AnalyticsPreferences enabled={measurementReady} />
        </LegalSection>
      </div>
      <LegalSection title="Manage your choices">
        <p>You can review, block or delete cookies and site storage using your browser settings. Clearing site storage can reset your theme preference and delete saved presets, company profiles and document drafts. If advertising consent is offered in your region, use its privacy controls to review, change or withdraw your consent. Google offers separate ad personalization controls in <a className={legalLink} href="https://myadcenter.google.com/">My Ad Center</a>.</p>
        <p>For questions about site storage or cookies, contact <SupportEmail />.</p>
      </LegalSection>
    </LegalPage>
  );
}
