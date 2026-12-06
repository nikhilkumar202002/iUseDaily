const productionOrigin = "https://iusedaily.app";
const cloudflareExport = process.env.IUSEDAILY_STATIC_TARGET === "cloudflare";
const officialEmail = "app.iusedaily@gmail.com";
const contactEmail = cloudflareExport ? officialEmail : getContactEmail() ?? officialEmail;

function siteOrigin(value?: string) {
  const url = new URL(value || productionOrigin);
  if (!["http:", "https:"].includes(url.protocol) || url.username || url.password ||
      url.pathname !== "/" || url.search || url.hash) {
    throw new Error("IUSEDAILY_SITE_URL must be an HTTP or HTTPS origin without a path.");
  }
  return url.origin;
}

export const site = {
  name: "iUseDaily",
  language: "en",
  productionOrigin,
  tagline: "Your Everyday Digital Companion",
  title: "Free PDF, Image, Developer & Business Tools",
  socials: [
    { label: "Instagram", href: "https://www.instagram.com/iuse.daily/" },
    { label: "Facebook", href: "https://www.facebook.com/profile.php?id=61596949721835" },
  ],
  legal: [
    { label: "Privacy Policy", href: "/privacy" },
    { label: "Terms and Conditions", href: "/terms" },
    { label: "Cookie Policy", href: "/cookies" },
    { label: "Disclaimer", href: "/disclaimer" },
  ],
  adsensePublisherId: "ca-pub-6182975591756557",
  origin: siteOrigin(cloudflareExport ? productionOrigin : process.env.IUSEDAILY_SITE_URL),
  contactEmail,
  contactEmailHref: `mailto:${encodeURIComponent(contactEmail).replace("%40", "@")}`,
  description: "Free online tools for PDFs, images, text, calculators, spreadsheets, business documents and developers. No sign-up, and files are processed in your browser.",
};

export const indiaToolsPath = "/tools/india";
export const indiaLocale = { language: "en-IN", openGraph: "en_IN", country: "India" };

export function getContactEmail(value = process.env.IUSEDAILY_CONTACT_EMAIL) {
  const email = value?.trim();
  return email && /^[A-Z0-9.!#$&'*+=?_\^{}|~-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i.test(email)
    ? email
    : undefined;
}
