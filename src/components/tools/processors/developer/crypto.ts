/**
 * Hashing, HMAC and UUID helpers built on the Web Crypto API.
 * Nothing here stores or transmits inputs.
 */

import { bytesToBase64 } from "./encoding";

export const hashAlgorithms = ["SHA-256", "SHA-384", "SHA-512", "SHA-1"] as const;
export type HashAlgorithm = (typeof hashAlgorithms)[number];
export const hmacAlgorithms = ["SHA-256", "SHA-384", "SHA-512"] as const;
export type HmacAlgorithm = (typeof hmacAlgorithms)[number];

export const cryptoLimits = { fileBytes: 200 * 1024 * 1024, textCharacters: 10 * 1024 * 1024 };

function subtle() {
  if (!globalThis.crypto?.subtle) throw new Error("This browser does not provide the Web Crypto API (a secure https:// page is required).");
  return globalThis.crypto.subtle;
}

export function toHex(buffer: ArrayBuffer | Uint8Array) {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  let out = "";
  for (const byte of bytes) out += byte.toString(16).padStart(2, "0");
  return out;
}

export type Digest = { hex: string; base64: string };

function toDigest(buffer: ArrayBuffer): Digest {
  return { hex: toHex(buffer), base64: bytesToBase64(new Uint8Array(buffer)) };
}

export async function hashBytes(algorithm: HashAlgorithm, data: BufferSource) {
  return toDigest(await subtle().digest(algorithm, data));
}

export async function hashText(algorithm: HashAlgorithm, text: string) {
  return hashBytes(algorithm, new TextEncoder().encode(text));
}

export type KeyFormat = "text" | "hex" | "base64";

export function keyBytes(key: string, format: KeyFormat): Uint8Array {
  if (format === "text") return new TextEncoder().encode(key);
  if (format === "hex") {
    const clean = key.replace(/\s+/g, "");
    if (!/^(?:[0-9a-fA-F]{2})*$/.test(clean)) throw new Error("Hex keys need an even number of 0-9 and a-f characters.");
    return Uint8Array.from(clean.match(/../g) ?? [], (pair) => parseInt(pair, 16));
  }
  const clean = key.replace(/\s+/g, "").replace(/-/g, "+").replace(/_/g, "/");
  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(clean)) throw new Error("The key is not valid Base64.");
  const binary = atob(clean.padEnd(clean.length + ((4 - (clean.length % 4)) % 4), "="));
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}

export async function hmac(algorithm: HmacAlgorithm, key: Uint8Array, message: string) {
  if (!key.length) throw new Error("Enter a secret key.");
  const cryptoKey = await subtle().importKey("raw", key as BufferSource, { name: "HMAC", hash: algorithm }, false, ["sign"]);
  return toDigest(await subtle().sign("HMAC", cryptoKey, new TextEncoder().encode(message)));
}

/** Normalises a pasted checksum (hex any case, or Base64) for comparison. */
export function normalizeChecksum(value: string) {
  const trimmed = value.trim();
  // Common "<hash>  filename" output from sha256sum and similar tools.
  const first = trimmed.split(/\s+/)[0] ?? "";
  return /^[0-9a-fA-F]+$/.test(first) ? first.toLowerCase() : first;
}

/** Constant-time string comparison (length is not secret). */
export function timingSafeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

function random(bytes: number) {
  if (!globalThis.crypto?.getRandomValues) throw new Error("Secure randomness (crypto.getRandomValues) is not available in this browser.");
  return globalThis.crypto.getRandomValues(new Uint8Array(bytes));
}

function formatUuid(bytes: Uint8Array) {
  const hex = toHex(bytes);
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

/** RFC 9562 version 4 (random) UUID from a CSPRNG. */
export function uuidV4() {
  if (typeof globalThis.crypto?.randomUUID === "function") return globalThis.crypto.randomUUID();
  const bytes = random(16);
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  return formatUuid(bytes);
}

let lastV7Ms = -1;
let lastV7Counter = 0;

/**
 * RFC 9562 version 7 (Unix-time ordered) UUID: 48-bit millisecond timestamp,
 * then random bits. Within the same millisecond a 12-bit counter in rand_a
 * (method 1 of RFC 9562 §6.2) keeps values generated here monotonic.
 */
export function uuidV7(now = Date.now()) {
  const bytes = random(16);
  let ms = Math.max(now, lastV7Ms);
  if (ms === lastV7Ms) {
    lastV7Counter++;
    if (lastV7Counter > 0xfff) {
      ms++;
      lastV7Counter = bytes[7] & 0x3ff;
    }
  } else lastV7Counter = ((bytes[6] & 0x03) << 8) | bytes[7];
  lastV7Ms = ms;
  const time = BigInt(ms);
  for (let i = 0; i < 6; i++) bytes[i] = Number((time >> BigInt(8 * (5 - i))) & BigInt(0xff));
  bytes[6] = 0x70 | ((lastV7Counter >> 8) & 0x0f);
  bytes[7] = lastV7Counter & 0xff;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  return formatUuid(bytes);
}

export const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-([1-8])[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/** Extracts the embedded timestamp from a UUID v7. */
export function uuidV7Time(uuid: string) {
  if (uuidPattern.exec(uuid)?.[1] !== "7") return undefined;
  return parseInt(uuid.replace(/-/g, "").slice(0, 12), 16);
}

export function generateUuids(version: 4 | 7, count: number) {
  const total = Math.min(Math.max(Math.trunc(count) || 1, 1), 10_000);
  return Array.from({ length: total }, () => (version === 7 ? uuidV7() : uuidV4()));
}
