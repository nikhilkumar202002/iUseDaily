/** Base64, Base64URL and URL encoding helpers (UTF-8 safe, strict validation). */

const utf8 = new TextEncoder();

export const encodingLimits = { characters: 10 * 1024 * 1024, fileBytes: 10 * 1024 * 1024 };

export function bytesToBase64(bytes: Uint8Array, url = false) {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  const encoded = btoa(binary);
  return url ? encoded.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "") : encoded;
}

export function textToBase64(text: string, url = false) {
  return bytesToBase64(utf8.encode(text), url);
}

export type Base64Variant = "standard" | "url" | "auto";

/** Decodes Base64 or Base64URL. Whitespace is ignored; anything else invalid throws. */
export function base64ToBytes(input: string, variant: Base64Variant = "auto"): Uint8Array {
  let value = input.replace(/\s+/g, "");
  if (!value) return new Uint8Array();
  const hasUrl = /[-_]/.test(value);
  const hasStd = /[+/]/.test(value);
  if (hasUrl && hasStd) throw new Error("The input mixes Base64 (+ /) and Base64URL (- _) characters.");
  if (variant === "standard" && hasUrl) throw new Error("“-” and “_” are Base64URL characters. Choose Base64URL or Auto.");
  if (variant === "url" && hasStd) throw new Error("“+” and “/” are standard Base64 characters. Choose Base64 or Auto.");
  const invalid = /[^A-Za-z0-9+/_=-]/.exec(value);
  if (invalid) throw new Error(`“${invalid[0]}” is not a Base64 character (position ${invalid.index + 1}).`);
  const padding = /=*$/.exec(value)![0].length;
  if (value.slice(0, value.length - padding).includes("=") || padding > 2) throw new Error("Padding “=” may appear only at the end (at most two).");
  value = value.replace(/=+$/, "").replace(/-/g, "+").replace(/_/g, "/");
  if (value.length % 4 === 1) throw new Error("The input length is not valid Base64 (one character too many or missing).");
  value += "=".repeat((4 - (value.length % 4)) % 4);
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

/** Decodes bytes as UTF-8 and reports whether the bytes were valid text. */
export function bytesToText(bytes: Uint8Array): { text: string; validUtf8: boolean } {
  try {
    return { text: new TextDecoder("utf-8", { fatal: true }).decode(bytes), validUtf8: true };
  } catch {
    return { text: new TextDecoder("utf-8").decode(bytes), validUtf8: false };
  }
}

/** Magic-number sniffing so decoded binaries can be offered with a sensible extension. */
export function sniffBytes(bytes: Uint8Array): { mime: string; extension: string; label: string } {
  const starts = (...sig: number[]) => sig.every((value, i) => bytes[i] === value);
  if (starts(0x89, 0x50, 0x4e, 0x47)) return { mime: "image/png", extension: "png", label: "PNG image" };
  if (starts(0xff, 0xd8, 0xff)) return { mime: "image/jpeg", extension: "jpg", label: "JPEG image" };
  if (starts(0x47, 0x49, 0x46, 0x38)) return { mime: "image/gif", extension: "gif", label: "GIF image" };
  if (starts(0x52, 0x49, 0x46, 0x46) && bytes[8] === 0x57 && bytes[9] === 0x45) return { mime: "image/webp", extension: "webp", label: "WebP image" };
  if (starts(0x25, 0x50, 0x44, 0x46)) return { mime: "application/pdf", extension: "pdf", label: "PDF document" };
  if (starts(0x50, 0x4b, 0x03, 0x04)) return { mime: "application/zip", extension: "zip", label: "ZIP archive (or Office document)" };
  if (starts(0x1f, 0x8b)) return { mime: "application/gzip", extension: "gz", label: "Gzip archive" };
  return { mime: "application/octet-stream", extension: "bin", label: "Binary data" };
}

export type UrlMode = "component" | "uri";

/**
 * encodeURIComponent escapes every reserved character (use for a single query
 * value or path segment). encodeURI keeps URL syntax such as : / ? # & =.
 */
export function urlEncode(text: string, mode: UrlMode) {
  try {
    return mode === "component" ? encodeURIComponent(text) : encodeURI(text);
  } catch {
    throw new Error("The text contains an unpaired surrogate character and cannot be encoded as UTF-8.");
  }
}

export function urlDecode(text: string, mode: UrlMode, plusAsSpace = false) {
  const source = plusAsSpace ? text.replace(/\+/g, " ") : text;
  try {
    return mode === "component" ? decodeURIComponent(source) : decodeURI(source);
  } catch {
    const bad = /%(?![0-9A-Fa-f]{2})/.exec(source);
    throw new Error(bad
      ? `Malformed escape at position ${bad.index + 1}: “%” must be followed by two hex digits.`
      : "The percent-escapes do not form valid UTF-8 text.");
  }
}

export type QueryParam = { key: string; value: string };

/** Parses a query string or full URL, keeping repeated keys and their order. */
export function parseQuery(input: string): { base: string; params: QueryParam[]; hash: string } {
  const trimmed = input.trim();
  const hashIndex = trimmed.indexOf("#");
  const hash = hashIndex >= 0 ? trimmed.slice(hashIndex) : "";
  const withoutHash = hashIndex >= 0 ? trimmed.slice(0, hashIndex) : trimmed;
  const queryIndex = withoutHash.indexOf("?");
  const looksLikeUrl = /^[a-z][a-z\d+.-]*:\/\//i.test(withoutHash) || withoutHash.startsWith("/");
  const base = queryIndex >= 0 ? withoutHash.slice(0, queryIndex) : looksLikeUrl ? withoutHash : "";
  const query = queryIndex >= 0 ? withoutHash.slice(queryIndex + 1) : looksLikeUrl ? "" : withoutHash;
  const params = query.split("&").filter(Boolean).map((pair) => {
    const eq = pair.indexOf("=");
    const rawKey = eq >= 0 ? pair.slice(0, eq) : pair;
    const rawValue = eq >= 0 ? pair.slice(eq + 1) : "";
    return { key: urlDecode(rawKey, "component", true), value: urlDecode(rawValue, "component", true) };
  });
  return { base, params, hash };
}

/** Builds a query string with encodeURIComponent; repeated keys are kept. */
export function buildQuery(base: string, params: QueryParam[], hash = "") {
  const query = params.filter(({ key }) => key !== "").map(({ key, value }) => `${encodeURIComponent(key)}=${encodeURIComponent(value)}`).join("&");
  const cleanBase = base.replace(/[?&]+$/, "");
  return `${cleanBase}${query ? `${cleanBase.includes("?") ? "&" : "?"}${query}` : ""}${hash}`;
}
