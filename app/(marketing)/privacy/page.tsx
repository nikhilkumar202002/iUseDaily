import Link from "next/link";
import { LegalPage, LegalSection, SupportEmail, legalLink } from "@/app/components/layout/legal-page";
import { pageMetadata } from "@/app/lib/seo";

const description = "Learn how iUseDaily handles site visits, local tool inputs, browser settings, support email and advertising verification.";
export const metadata = pageMetadata("/privacy", "Privacy Policy", description);

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy Policy" description={description}>
      <LegalSection title="Who we are and what this covers">
        <p>iUseDaily operates iusedaily.app. This policy covers the public website, its free browser tools, its product previews and messages you send to the iUseDaily support inbox. Reach the site operator at <SupportEmail />.</p>
      </LegalSection>
      <LegalSection title="What happens to tool inputs and outputs">
        <p>The public tools read selected PDF, image, spreadsheet, CSV and TSV files in your browser. Their processors handle text, passwords, QR data, calculator values, spreadsheet records, business document details such as customer, bank and item information, company logos, product and barcode data, source code, JSON, API responses, tokens, secret keys and generated outputs in the browser. These processors do not send those inputs to an iUseDaily processing server. Selecting a file in a tool gives the browser access to that file for processing. Choosing Download saves a copy through your browser.</p>
        <p>The Data Cleaner, Business Document Generator and Barcode &amp; Label Studio save information in this browser only when you choose a save action. Saved cleaning presets and label presets contain settings. A saved company profile or document draft contains the details you entered, which can include banking details, customer information, logos and signature images. Browser storage is not encrypted by iUseDaily, can be read by others using the same browser profile and can be cleared by the browser. Use the Delete controls in each tool or clear site storage to remove saved items.</p>
        <p>Copies you download, clipboard contents you choose to copy, and any prints or files you share are managed by your device or the services you choose to use.</p>
      </LegalSection>
      <LegalSection title="Site requests, search and preferences">
        <p>Cloudflare delivers the website and helps secure it. To serve and protect requests, its infrastructure may process technical details such as IP address, requested URL, browser information and security signals. Our pages also request fonts, scripts, images and, for some PDF operations, a PDF.js worker served by the site.</p>
        <p>Submitted tool-directory searches and filters may appear in the page URL, browser history and hosting requests. Search for a tool name or task and leave personal information out of searches. The light or dark theme setting is saved in browser storage. The developer tools save your favourite tools, recently used tool names and editor display settings in browser storage, but not your inputs. The Markdown Preview blocks remote images unless you allow them; when allowed, your browser requests those images from their hosts. See the <Link className={legalLink} href="/cookies">Cookie Policy</Link> for controls and details.</p>
      </LegalSection>
      <LegalSection title="Optional measurement">
        <p>When optional measurement is available, Google Tag Manager loads on public pages only after analytics consent. We use Google Analytics to understand which pages and tools people use. Google Analytics may use cookies and process technical information such as your browser, device and IP address. Page-view measurement uses the page path without search terms or fragments, and a previous public page when available. Tool activity includes the tool name and action, such as starting an operation or downloading a result. Tool inputs, uploaded filenames and generated outputs are excluded. You can change or withdraw your choice through Cookie Preferences in the footer or in the <Link className={legalLink} href="/cookies#cookie-preferences">Cookie Policy</Link>. Where Google Privacy &amp; Messaging applies, it manages the applicable consent choices.</p>
      </LegalSection>
      <LegalSection title="Google AdSense">
        <p>The homepage loads the Google AdSense script for site verification and Google Privacy &amp; Messaging where available. Loading it sends a request to Google. iUseDaily has no site-managed ad placements.</p>
        <p>If ads are enabled, Google and other ad vendors may place and read cookies in your browser or use web beacons, IP addresses and similar identifiers to serve and measure ads. These vendors may use information about visits to this and other sites to personalize ads, subject to applicable consent and your settings. Where Google’s consent message is available, use its privacy controls to accept, decline or change your advertising choices.</p>
        <p>Read <a className={legalLink} href="https://policies.google.com/technologies/partner-sites">how Google uses information from partner sites</a> and the <a className={legalLink} href="https://policies.google.com/privacy">Google Privacy Policy</a>. You can manage Google ad personalization in <a className={legalLink} href="https://myadcenter.google.com/">My Ad Center</a>.</p>
      </LegalSection>
      <LegalSection title="Support email and retention">
        <p>When you email us, we receive your address and the contents of your message. We use that information to respond, investigate reported issues and follow up on requests. Mail may remain in the support inbox as long as needed to handle the request or meet applicable obligations. Our hosting and email providers apply their own retention controls. We do not publish fixed retention periods for those systems.</p>
      </LegalSection>
      <LegalSection title="Service providers and international processing">
        <p>Cloudflare provides hosting. Google provides optional measurement, AdSense verification and privacy messaging, and Gmail receives support messages. These providers may process information in countries outside yours. External websites have their own privacy practices.</p>
      </LegalSection>
      <LegalSection title="Your choices and privacy rights">
        <p>You can clear site storage or limit cookies in your browser, and you can contact <SupportEmail /> about your data. Depending on applicable law, you may have rights to request access, correction or deletion, restrict or object to processing, withdraw consent or contact a data protection authority.</p>
      </LegalSection>
      <LegalSection title="Children and safe use">
        <p>The public tools are intended for general use and do not require an account. Avoid sending personal information about children to support. If you believe a child shared personal information with us, email us so we can review the request.</p>
        <p>Access the site over HTTPS and keep your browser current. Keep your own copies of important files, and avoid emailing confidential documents or passwords. We will update the date above when this policy changes.</p>
      </LegalSection>
    </LegalPage>
  );
}
