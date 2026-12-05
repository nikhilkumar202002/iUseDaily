import { LegalPage, LegalSection, SupportEmail } from "@/app/components/layout/legal-page";
import { pageMetadata } from "@/app/lib/seo";

const description = "Understand the limits of iUseDaily tool outputs, including PDF edits, financial estimates, BMI and password strength.";
export const metadata = pageMetadata("/disclaimer", "Disclaimer", description);

export default function DisclaimerPage() {
  return (
    <LegalPage title="Disclaimer" description={description}>
      <LegalSection title="General information and output quality">
        <p>iUseDaily guides and tools provide general information. Results depend on the input, selected options and browser. Keep original files and review generated files before submitting, printing or sharing them. PDF edits can affect links, forms or document features, and image conversion can change dimensions, transparency or quality depending on the format and options.</p>
      </LegalSection>
      <LegalSection title="Financial and tax calculations">
        <p>Loan EMI results are estimates based on the entered principal, annual rate and term. Actual lender terms, fees, payment schedules and amounts may differ. GST calculations apply the rate you enter. Verify the correct rate, place of supply and tax treatment for the transaction before using the output on an invoice or return.</p>
      </LegalSection>
      <LegalSection title="Business documents, spreadsheets and barcodes">
        <p>The Business Document Generator applies the prices, discounts, tax labels and rates you enter. It does not determine tax obligations, place of supply, numbering rules or e-invoicing requirements, and its documents are not certified as compliant with any jurisdiction’s invoicing rules. Document numbers are the values you enter and are not checked for uniqueness. Currency selection changes formatting only and does not convert amounts.</p>
        <p>The Data Cleaner checks email address syntax and phone number formats. It does not verify that a mailbox exists or that a phone number is active. Review previews before applying changes and keep your original files.</p>
        <p>The Barcode &amp; Label Studio encodes the values you supply. Generating a barcode does not register a GTIN or assign an official GS1 identifier. Scanner compatibility depends on the printer, media, dimensions and scanner, so print and scan a proof before producing labels in quantity. Label templates are not courier shipping labels and do not confirm compliance with food, cosmetic, medical or other labelling regulations.</p>
      </LegalSection>
      <LegalSection title="Health calculations">
        <p>BMI is a general screening measure. It does not diagnose a condition or directly measure body fat. Discuss health decisions or individual interpretation with a qualified professional.</p>
      </LegalSection>
      <LegalSection title="Passwords and external services">
        <p>Password strength estimates use heuristics and depend on assumptions about guessing. Use a unique password for each account and follow the service’s requirements. Linked sites control their own availability, content and privacy practices. Use the site within your browser’s capabilities and email <SupportEmail /> to report errors.</p>
      </LegalSection>
    </LegalPage>
  );
}
