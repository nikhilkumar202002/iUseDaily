/**
 * JWT decoding only. Decoding reads the Base64URL header and payload; it does
 * not verify the signature, so decoded claims must not be trusted.
 */

import { base64ToBytes, bytesToText } from "./encoding";
import { parseJson, stringifyJson, toJs, type JsonNode } from "./json";

export type JwtClaimTime = { claim: "iat" | "exp" | "nbf"; seconds: number; iso: string };

export type DecodedJwt = {
  header: JsonNode;
  payload: JsonNode;
  headerText: string;
  payloadText: string;
  signature: string;
  algorithm?: string;
  type?: string;
  keyId?: string;
  issuer?: string;
  subject?: string;
  audience?: string[];
  times: JwtClaimTime[];
  /** "unsecured" when alg is "none". */
  warnings: string[];
};

export type JwtStatus = { state: "valid-window" | "expired" | "not-yet-valid" | "no-expiry"; detail: string };

function decodeSegment(segment: string, name: string): { node: JsonNode; text: string } {
  if (!segment) throw new Error(`The ${name} segment is empty.`);
  if (/[+/=]/.test(segment)) throw new Error(`The ${name} uses standard Base64 characters (+ / =). JWT segments must be Base64URL without padding.`);
  let bytes: Uint8Array;
  try {
    bytes = base64ToBytes(segment, "url");
  } catch (error) {
    throw new Error(`The ${name} is not valid Base64URL: ${(error as Error).message}`);
  }
  const { text, validUtf8 } = bytesToText(bytes);
  if (!validUtf8) throw new Error(`The ${name} does not decode to UTF-8 text.`);
  try {
    const { root } = parseJson(text);
    if (root.type !== "object") throw new Error("not an object");
    return { node: root, text: stringifyJson(root, { indent: 2 }) };
  } catch (error) {
    throw new Error(`The ${name} is not a JSON object${error instanceof Error && error.message !== "not an object" ? `: ${error.message}` : "."}`);
  }
}

export function decodeJwt(token: string): DecodedJwt {
  const value = token.trim().replace(/^Bearer\s+/i, "");
  if (!value) throw new Error("Paste a JWT to decode.");
  if (value.length > 64 * 1024) throw new Error("The token is longer than 64 KB.");
  const parts = value.split(".");
  if (parts.length === 5) throw new Error("This looks like an encrypted JWE (5 segments). Its payload cannot be read without the decryption key.");
  if (parts.length !== 3) throw new Error(`A JWS token has 3 segments separated by dots; this input has ${parts.length}.`);
  const header = decodeSegment(parts[0], "header");
  const payload = decodeSegment(parts[1], "payload");
  const h = toJs(header.node) as Record<string, unknown>;
  const p = toJs(payload.node) as Record<string, unknown>;
  const str = (value: unknown) => (typeof value === "string" ? value : undefined);
  const warnings: string[] = [];
  const algorithm = str(h.alg);
  if (!algorithm) warnings.push("The header has no “alg” parameter.");
  if (algorithm?.toLowerCase() === "none") warnings.push("alg is “none”: this token is unsecured and carries no signature.");
  if (algorithm?.toLowerCase() !== "none" && !parts[2]) warnings.push("The signature segment is empty.");
  const audience = typeof p.aud === "string" ? [p.aud] : Array.isArray(p.aud) ? p.aud.filter((item): item is string => typeof item === "string") : undefined;
  const times: JwtClaimTime[] = [];
  for (const claim of ["iat", "nbf", "exp"] as const) {
    const raw = p[claim];
    if (raw === undefined) continue;
    if (typeof raw !== "number" || !Number.isFinite(raw)) {
      warnings.push(`“${claim}” should be a NumericDate (seconds since 1970), not ${typeof raw === "string" ? "a string" : typeof raw}.`);
      continue;
    }
    if (raw > 1e11) warnings.push(`“${claim}” looks like milliseconds. JWT NumericDate values are in seconds.`);
    const date = new Date(raw * 1000);
    times.push({ claim, seconds: raw, iso: Number.isNaN(date.getTime()) ? "Invalid date" : date.toISOString() });
  }
  return {
    header: header.node,
    payload: payload.node,
    headerText: header.text,
    payloadText: payload.text,
    signature: parts[2],
    algorithm,
    type: str(h.typ),
    keyId: str(h.kid),
    issuer: str(p.iss),
    subject: str(p.sub),
    audience,
    times,
    warnings,
  };
}

/** Time-window status relative to `now` (ms). Does not imply the token is authentic. */
export function jwtStatus(decoded: DecodedJwt, now: number, leewaySeconds = 0): JwtStatus {
  const exp = decoded.times.find(({ claim }) => claim === "exp");
  const nbf = decoded.times.find(({ claim }) => claim === "nbf");
  const seconds = now / 1000;
  if (nbf && seconds + leewaySeconds < nbf.seconds) return { state: "not-yet-valid", detail: `Not valid before ${nbf.iso}` };
  if (exp && seconds - leewaySeconds >= exp.seconds) return { state: "expired", detail: `Expired at ${exp.iso}` };
  if (exp) return { state: "valid-window", detail: `Expires at ${exp.iso}` };
  return { state: "no-expiry", detail: "No “exp” claim: the token does not expire by itself." };
}

export function relativeTime(fromMs: number, toMs: number) {
  const diff = Math.round((toMs - fromMs) / 1000);
  const abs = Math.abs(diff);
  const units: [string, number][] = [["day", 86400], ["hour", 3600], ["minute", 60], ["second", 1]];
  const [unit, size] = units.find(([, size]) => abs >= size) ?? ["second", 1];
  const amount = Math.floor(abs / size);
  const text = `${amount} ${unit}${amount === 1 ? "" : "s"}`;
  return diff >= 0 ? `in ${text}` : `${text} ago`;
}

/** Synthetic sample token. Its signature segment is a placeholder and is not valid. */
export const sampleJwt = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJodHRwczovL2F1dGguZXhhbXBsZS5jb20iLCJzdWIiOiJ1c2VyXzEyMyIsImF1ZCI6ImFwaS5leGFtcGxlLmNvbSIsIm5hbWUiOiJBc2hhIFRlc3QiLCJyb2xlIjoiZWRpdG9yIiwiaWF0IjoxNzY1MDAwMDAwLCJuYmYiOjE3NjUwMDAwMDAsImV4cCI6MTc2NTAwMzYwMH0.c2FtcGxlLXNpZ25hdHVyZS1ub3QtdmVyaWZpZWQ";
