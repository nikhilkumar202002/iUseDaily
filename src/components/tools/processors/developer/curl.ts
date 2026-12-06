/** Builds cURL commands with correct quoting for POSIX shells and PowerShell. */

export type Shell = "posix" | "powershell";
export type KeyValue = { key: string; value: string; enabled?: boolean };
export type CurlRequest = {
  method: string;
  url: string;
  query: KeyValue[];
  headers: KeyValue[];
  body: { kind: "none" | "json" | "form" | "raw"; text: string; form: KeyValue[] };
  auth: { kind: "none" | "bearer" | "basic"; token: string; username: string; password: string };
  options: { followRedirects: boolean; includeHeaders: boolean; insecure: boolean; compressed: boolean; multiline: boolean };
};

/** POSIX single quotes: everything literal; a ' becomes '\''. */
export function quotePosix(value: string) {
  return `'${value.replace(/'/g, `'\\''`)}'`;
}

/** PowerShell single quotes: everything literal; a ' is doubled. */
export function quotePowerShell(value: string) {
  return `'${value.replace(/['‘’‚‛]/g, (quote) => quote + quote)}'`;
}

export function buildUrl(url: string, query: KeyValue[]) {
  const active = query.filter(({ key, enabled }) => key && enabled !== false);
  if (!active.length) return url;
  const hashIndex = url.indexOf("#");
  const base = hashIndex >= 0 ? url.slice(0, hashIndex) : url;
  const hash = hashIndex >= 0 ? url.slice(hashIndex) : "";
  const qs = active.map(({ key, value }) => `${encodeURIComponent(key)}=${encodeURIComponent(value)}`).join("&");
  return `${base}${base.includes("?") ? (/[?&]$/.test(base) ? "" : "&") : "?"}${qs}${hash}`;
}

export function validateRequest(request: CurlRequest): string[] {
  const problems: string[] = [];
  try {
    const parsed = new URL(buildUrl(request.url, request.query));
    if (!/^https?:$/.test(parsed.protocol)) problems.push("Only http:// and https:// URLs are supported.");
  } catch {
    problems.push("Enter a full URL including https://.");
  }
  if (!/^[A-Z]+$/.test(request.method)) problems.push("The method must be an uppercase token such as GET or POST.");
  for (const { key, value } of request.headers) {
    if (key && !/^[!#$%&'*+.^_`|~0-9A-Za-z-]+$/.test(key)) problems.push(`Header name “${key}” contains characters HTTP does not allow.`);
    if (/[\r\n]/.test(value)) problems.push(`Header “${key}” contains a line break.`);
  }
  if (request.body.kind === "json" && request.body.text.trim()) {
    try {
      JSON.parse(request.body.text);
    } catch {
      problems.push("The JSON body is not valid JSON.");
    }
  }
  if (request.auth.kind === "basic" && request.auth.username.includes(":")) problems.push("Basic auth usernames cannot contain “:”.");
  return problems;
}

export function buildCurl(request: CurlRequest, shell: Shell) {
  const q = shell === "posix" ? quotePosix : quotePowerShell;
  const parts: string[] = [shell === "posix" ? "curl" : "curl.exe"];
  const headers = request.headers.filter(({ key, enabled }) => key && enabled !== false);
  const hasHeader = (name: string) => headers.some(({ key }) => key.toLowerCase() === name.toLowerCase());
  const bodyKinds = request.body.kind !== "none";
  // -I sends a real HEAD request; "-X HEAD" makes curl wait for a body that never comes.
  if (request.method === "HEAD") parts.push("-I");
  else if (request.method !== "GET" || bodyKinds) parts.push(`-X ${request.method}`);
  if (request.options.followRedirects) parts.push("-L");
  if (request.options.includeHeaders) parts.push("-i");
  if (request.options.compressed) parts.push("--compressed");
  if (request.options.insecure) parts.push("-k");
  for (const { key, value } of headers) parts.push(`-H ${q(`${key}: ${value}`)}`);
  if (request.auth.kind === "bearer" && request.auth.token) parts.push(`-H ${q(`Authorization: Bearer ${request.auth.token}`)}`);
  if (request.auth.kind === "basic" && (request.auth.username || request.auth.password)) parts.push(`-u ${q(`${request.auth.username}:${request.auth.password}`)}`);
  if (request.body.kind === "json") {
    if (!hasHeader("content-type")) parts.push(`-H ${q("Content-Type: application/json")}`);
    parts.push(`--data-raw ${q(request.body.text)}`);
  } else if (request.body.kind === "raw") {
    parts.push(`--data-raw ${q(request.body.text)}`);
  } else if (request.body.kind === "form") {
    // --data-urlencode encodes each value; names are sent as written.
    for (const { key, value, enabled } of request.body.form) if (key && enabled !== false) parts.push(`--data-urlencode ${q(`${key}=${value}`)}`);
  }
  parts.push(q(buildUrl(request.url, request.query)));
  if (!request.options.multiline) return parts.join(" ");
  const continuation = shell === "posix" ? " \\\n  " : " `\n  ";
  return parts.join(continuation);
}
