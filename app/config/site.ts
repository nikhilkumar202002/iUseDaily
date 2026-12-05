const defaultOrigin = "https://iusedaily.app";
const contactEmail = getContactEmail() ?? "app.iusedaily@gmail.com";

function siteOrigin(value?: string) {
  const url = new URL(value || defaultOrigin);
  if (!["http:", "https:"].includes(url.protocol) || url.username || url.password ||
      url.pathname !== "/" || url.search || url.hash) {
    throw new Error("IUSEDAILY_SITE_URL must be an HTTP or HTTPS origin without a path.");
  }
  return url.origin;
}

export const site = {
  name: "iUseDaily",
  language: "en",
  origin: siteOrigin(process.env.IUSEDAILY_SITE_URL),
  contactEmail,
  contactEmailHref: `mailto:${encodeURIComponent(contactEmail).replace("%40", "@")}`,
  description: "Free online tools for PDFs, images, text, calculations, and everyday tasks. Open a tool and get to work in your browser.",
};

export const indiaToolsPath = "/tools/india";
export const indiaLocale = { language: "en-IN", openGraph: "en_IN", country: "India" };

export function getContactEmail(value = process.env.IUSEDAILY_CONTACT_EMAIL) {
  const email = value?.trim();
  return email && /^[A-Z0-9.!#$&'*+=?_\^{}|~-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i.test(email)
    ? email
    : undefined;
}
