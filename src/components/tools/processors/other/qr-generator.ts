/**
 * QR Code Generator Engine
 *
 * Provides typed payload builders and generators for:
 * - URL (with auto-https prefixing)
 * - Plain Text (Unicode & multiline)
 * - Wi-Fi Network (WPA/WPA2, WEP, Open, Hidden, with standard character escaping)
 * - Email (mailto URI with subject & body)
 * - Phone Call (tel URI)
 * - SMS (smsto/sms URI)
 * - vCard 3.0 (Contact Card)
 * - Error correction levels (L, M, Q, H)
 * - PNG and SVG generation using `qrcode`
 * - Color contrast validation
 */

import QRCode from "qrcode";

export type QRCodeType =
  | "url"
  | "text"
  | "wifi"
  | "email"
  | "phone"
  | "sms"
  | "vcard";

export type QRErrorCorrectionLevel = "L" | "M" | "Q" | "H";

export interface QROptions {
  width?: number;
  margin?: number;
  errorCorrectionLevel?: QRErrorCorrectionLevel;
  color?: {
    dark?: string; // Foreground color hex
    light?: string; // Background color hex
  };
}

export interface WifiOptions {
  ssid: string;
  password?: string;
  security: "WPA" | "WEP" | "nopass";
  hidden?: boolean;
}

export interface EmailOptions {
  address: string;
  subject?: string;
  body?: string;
}

export interface SmsOptions {
  phone: string;
  message?: string;
}

export interface VCardOptions {
  firstName: string;
  lastName?: string;
  phone?: string;
  email?: string;
  organization?: string;
  title?: string;
  url?: string;
  street?: string;
  city?: string;
  state?: string;
  zip?: string;
  country?: string;
}

// ---------------------------------------------------------------------------
// Payload Builders & Escaping
// ---------------------------------------------------------------------------

/**
 * Validates and formats URL payload. Adds https:// if protocol is omitted.
 */
export function buildUrlPayload(url: string): { payload: string; isValid: boolean; error?: string } {
  const trimmed = url.trim();
  if (!trimmed) {
    return { payload: "", isValid: false, error: "Please enter a valid website URL." };
  }

  let fullUrl = trimmed;
  if (!/^https?:\/\//i.test(fullUrl)) {
    fullUrl = `https://${fullUrl}`;
  }

  try {
    const parsed = new URL(fullUrl);
    if (!parsed.hostname || !parsed.hostname.includes(".")) {
      return { payload: fullUrl, isValid: false, error: "Please enter a valid domain name (e.g. example.com)." };
    }
    return { payload: fullUrl, isValid: true };
  } catch {
    return { payload: fullUrl, isValid: false, error: "Malformed URL format." };
  }
}

/**
 * Builds Plain Text payload.
 */
export function buildTextPayload(text: string): { payload: string; isValid: boolean; error?: string } {
  if (!text || text.trim().length === 0) {
    return { payload: "", isValid: false, error: "Please enter some text." };
  }
  return { payload: text, isValid: true };
}

/**
 * Escapes special characters for Wi-Fi QR strings (WIFI:...):
 * Backslashes, semicolons, colons, and commas must be escaped with a backslash.
 */
function escapeWifiString(str: string): string {
  return str.replace(/([\\;:,"])/g, "\\$1");
}

/**
 * Builds standard Wi-Fi payload:
 * WIFI:T:WPA;S:NetworkSSID;P:NetworkPassword;H:false;;
 */
export function buildWifiPayload(wifi: WifiOptions): { payload: string; isValid: boolean; error?: string } {
  const ssid = wifi.ssid.trim();
  if (!ssid) {
    return { payload: "", isValid: false, error: "Wi-Fi Network Name (SSID) is required." };
  }

  const escapedSsid = escapeWifiString(ssid);
  const security = wifi.security || "WPA";
  const hidden = wifi.hidden ? "true" : "false";

  if (security === "nopass") {
    return {
      payload: `WIFI:T:nopass;S:${escapedSsid};H:${hidden};;`,
      isValid: true,
    };
  }

  const password = wifi.password || "";
  const escapedPassword = escapeWifiString(password);

  return {
    payload: `WIFI:T:${security};S:${escapedSsid};P:${escapedPassword};H:${hidden};;`,
    isValid: true,
  };
}

/**
 * Builds mailto: URI payload with optional subject & body.
 */
export function buildEmailPayload(email: EmailOptions): { payload: string; isValid: boolean; error?: string } {
  const address = email.address.trim();
  if (!address || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)) {
    return { payload: "", isValid: false, error: "Please enter a valid email address (e.g. name@example.com)." };
  }

  const params = new URLSearchParams();
  if (email.subject?.trim()) {
    params.set("subject", email.subject.trim());
  }
  if (email.body?.trim()) {
    params.set("body", email.body.trim());
  }

  const queryString = params.toString();
  const payload = queryString ? `mailto:${address}?${queryString}` : `mailto:${address}`;

  return { payload, isValid: true };
}

/**
 * Builds tel: URI payload.
 */
export function buildPhonePayload(phone: string): { payload: string; isValid: boolean; error?: string } {
  const cleaned = phone.trim();
  if (!cleaned) {
    return { payload: "", isValid: false, error: "Please enter a phone number." };
  }
  // Remove spaces, hyphens, parentheses for tel URI while preserving + for international code
  const sanitized = cleaned.replace(/[\s\(\)\-]/g, "");
  return { payload: `tel:${sanitized}`, isValid: true };
}

/**
 * Builds smsto: URI payload.
 */
export function buildSmsPayload(sms: SmsOptions): { payload: string; isValid: boolean; error?: string } {
  const phone = sms.phone.trim().replace(/[\s\(\)\-]/g, "");
  if (!phone) {
    return { payload: "", isValid: false, error: "Please enter a phone number for SMS." };
  }

  const message = sms.message?.trim() || "";
  const payload = message ? `smsto:${phone}:${message}` : `smsto:${phone}`;
  return { payload, isValid: true };
}

/**
 * Builds vCard 3.0 standard payload.
 */
export function buildVCardPayload(vcard: VCardOptions): { payload: string; isValid: boolean; error?: string } {
  const firstName = vcard.firstName.trim();
  const lastName = (vcard.lastName || "").trim();

  if (!firstName && !lastName) {
    return { payload: "", isValid: false, error: "Please enter at least a first or last name." };
  }

  const fullName = [firstName, lastName].filter(Boolean).join(" ");
  const lines: string[] = [
    "BEGIN:VCARD",
    "VERSION:3.0",
    `N:${lastName};${firstName};;;`,
    `FN:${fullName}`,
  ];

  if (vcard.organization?.trim()) lines.push(`ORG:${vcard.organization.trim()}`);
  if (vcard.title?.trim()) lines.push(`TITLE:${vcard.title.trim()}`);
  if (vcard.phone?.trim()) lines.push(`TEL;TYPE=CELL:${vcard.phone.trim()}`);
  if (vcard.email?.trim()) lines.push(`EMAIL;TYPE=INTERNET:${vcard.email.trim()}`);
  if (vcard.url?.trim()) {
    let url = vcard.url.trim();
    if (!/^https?:\/\//i.test(url)) url = `https://${url}`;
    lines.push(`URL:${url}`);
  }

  const addrParts = [
    "", // PO Box
    "", // Extended address
    (vcard.street || "").trim(),
    (vcard.city || "").trim(),
    (vcard.state || "").trim(),
    (vcard.zip || "").trim(),
    (vcard.country || "").trim(),
  ];

  if (addrParts.slice(2).some(Boolean)) {
    lines.push(`ADR;TYPE=WORK:;;${addrParts.slice(2).join(";")}`);
  }

  lines.push("END:VCARD");
  return { payload: lines.join("\n"), isValid: true };
}

// ---------------------------------------------------------------------------
// QR Code Image & SVG Generators
// ---------------------------------------------------------------------------

/**
 * Generates PNG data URL from QR content.
 */
export async function generateQRPNGDataUrl(
  text: string,
  options?: QROptions
): Promise<string> {
  const opts: QRCode.QRCodeToDataURLOptions = {
    errorCorrectionLevel: options?.errorCorrectionLevel || "M",
    margin: options?.margin ?? 4,
    width: options?.width || 512,
    color: {
      dark: options?.color?.dark || "#000000",
      light: options?.color?.light || "#ffffff",
    },
  };

  return QRCode.toDataURL(text, opts);
}

/**
 * Generates standalone SVG markup string from QR content.
 */
export async function generateQRSVGString(
  text: string,
  options?: QROptions
): Promise<string> {
  const opts: QRCode.QRCodeToStringOptions = {
    type: "svg",
    errorCorrectionLevel: options?.errorCorrectionLevel || "M",
    margin: options?.margin ?? 4,
    width: options?.width || 512,
    color: {
      dark: options?.color?.dark || "#000000",
      light: options?.color?.light || "#ffffff",
    },
  };

  return QRCode.toString(text, opts);
}

// ---------------------------------------------------------------------------
// Color Contrast Calculator
// ---------------------------------------------------------------------------

function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const clean = hex.replace("#", "");
  if (clean.length === 3) {
    return {
      r: parseInt(clean[0] + clean[0], 16),
      g: parseInt(clean[1] + clean[1], 16),
      b: parseInt(clean[2] + clean[2], 16),
    };
  }
  if (clean.length === 6) {
    return {
      r: parseInt(clean.substring(0, 2), 16),
      g: parseInt(clean.substring(2, 4), 16),
      b: parseInt(clean.substring(4, 6), 16),
    };
  }
  return null;
}

function getLuminance(r: number, g: number, b: number): number {
  const a = [r, g, b].map((v) => {
    v /= 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  return a[0] * 0.2126 + a[1] * 0.7152 + a[2] * 0.0722;
}

/**
 * Returns WCAG contrast ratio between two hex colors (e.g. 21 for black on white).
 */
export function getContrastRatio(fgHex: string, bgHex: string): number {
  const fg = hexToRgb(fgHex);
  const bg = hexToRgb(bgHex);
  if (!fg || !bg) return 21;

  const lum1 = getLuminance(fg.r, fg.g, fg.b);
  const lum2 = getLuminance(bg.r, bg.g, bg.b);
  const brightest = Math.max(lum1, lum2);
  const darkest = Math.min(lum1, lum2);

  return (brightest + 0.05) / (darkest + 0.05);
}
