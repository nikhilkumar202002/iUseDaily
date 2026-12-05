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
      <LegalSection title="Health calculations">
        <p>BMI is a general screening measure. It does not diagnose a condition or directly measure body fat. Discuss health decisions or individual interpretation with a qualified professional.</p>
      </LegalSection>
      <LegalSection title="Passwords and external services">
        <p>Password strength estimates use heuristics and depend on assumptions about guessing. Use a unique password for each account and follow the service’s requirements. Linked sites control their own availability, content and privacy practices. Use the site within your browser’s capabilities and email <SupportEmail /> to report errors.</p>
      </LegalSection>
    </LegalPage>
  );
}
