/**
 * HTTP status code reference. Standard codes follow the IANA HTTP Status Code
 * Registry and RFC 9110 (HTTP Semantics) unless another RFC is cited.
 * Unofficial codes are vendor-specific and labelled as such.
 */

export type HttpStatus = {
  code: number;
  name: string;
  source: string;
  meaning: string;
  causes: string;
  guidance: string;
  status: "standard" | "deprecated" | "unofficial";
};

type Row = [number, string, string, string, string, string, HttpStatus["status"]?];

const rows: Row[] = [
  [100, "Continue", "RFC 9110 §15.2.1", "The server received the request headers and the client should send the body.", "A client sent Expect: 100-continue before a large upload.", "Usually handled by HTTP libraries. If uploads stall, check proxies that do not support Expect: 100-continue."],
  [101, "Switching Protocols", "RFC 9110 §15.2.2", "The server agrees to switch protocols as requested in the Upgrade header.", "WebSocket handshakes and other Upgrade requests.", "Expected for WebSocket connections. If you get 400/426 instead, check that proxies forward Upgrade and Connection headers."],
  [102, "Processing", "RFC 2518", "An interim WebDAV response indicating the request is still being processed.", "Long-running WebDAV operations on older servers.", "Deprecated: not part of the current WebDAV specification (RFC 4918). Clients should not rely on it.", "deprecated"],
  [103, "Early Hints", "RFC 8297", "An interim response with Link headers so the browser can preload resources before the final response.", "Servers or CDNs sending preload or preconnect hints.", "Only hints are sent; the final response follows. Use for critical CSS or fonts, and test that intermediaries pass it through."],
  [200, "OK", "RFC 9110 §15.3.1", "The request succeeded. The body depends on the method.", "A normal successful GET, POST or other request.", "Do not use 200 with an error body for failures; clients and monitoring tools treat it as success."],
  [201, "Created", "RFC 9110 §15.3.2", "The request created one or more new resources.", "A POST or PUT that created a record.", "Include a Location header pointing to the new resource where possible."],
  [202, "Accepted", "RFC 9110 §15.3.3", "The request was accepted for processing, but processing has not finished.", "Queued jobs, asynchronous exports or batch operations.", "Return a way to check progress, such as a status URL. 202 does not guarantee the work will succeed."],
  [203, "Non-Authoritative Information", "RFC 9110 §15.3.4", "The request succeeded but a transforming proxy modified the response.", "Proxies that rewrite responses from the origin.", "Rare. Origin servers normally use 200."],
  [204, "No Content", "RFC 9110 §15.3.5", "The request succeeded and there is no response body.", "DELETE requests, saves with nothing to return, CORS preflight responses.", "Do not send a body. Clients that always call response.json() will fail on 204."],
  [205, "Reset Content", "RFC 9110 §15.3.6", "The request succeeded and the client should reset the document view, for example clear a form.", "Rarely used form submissions.", "Must not include a body. Most APIs use 204 instead."],
  [206, "Partial Content", "RFC 9110 §15.3.7", "The server is returning only the byte ranges requested with a Range header.", "Video streaming, resumable downloads.", "Check Content-Range. If you expected the full file, remove the Range header."],
  [207, "Multi-Status", "RFC 4918", "WebDAV: the body contains separate status codes for multiple operations.", "WebDAV PROPFIND and batch operations.", "Parse each sub-status in the XML body; the overall 207 does not mean every operation succeeded."],
  [208, "Already Reported", "RFC 5842", "WebDAV: members of a binding were already listed earlier in the same response.", "WebDAV binding extensions.", "Specialised; seen only with WebDAV bindings."],
  [226, "IM Used", "RFC 3229", "The response is the result of instance manipulations (delta encoding) applied to the resource.", "HTTP delta encoding.", "Rarely implemented."],
  [300, "Multiple Choices", "RFC 9110 §15.4.1", "The resource has several representations and the client may choose one.", "Content negotiation with no single preferred option.", "Rare in practice. Prefer redirecting to a default representation."],
  [301, "Moved Permanently", "RFC 9110 §15.4.2", "The resource has a new permanent URL, given in the Location header.", "Domain or URL structure changes, HTTP to HTTPS redirects.", "Browsers cache 301s aggressively. Clients may change POST to GET; use 308 to keep the method."],
  [302, "Found", "RFC 9110 §15.4.3", "The resource is temporarily at another URL.", "Login redirects, temporary moves.", "Clients may change POST to GET. Use 303 to require GET, or 307 to keep the method."],
  [303, "See Other", "RFC 9110 §15.4.4", "The client should fetch another URL with GET.", "Redirect after a form POST (Post/Redirect/Get).", "Ideal after a successful POST so refreshing the page does not resubmit the form."],
  [304, "Not Modified", "RFC 9110 §15.4.5", "The cached copy is still valid; no body is sent.", "Conditional requests with If-None-Match or If-Modified-Since.", "Normal caching behaviour. If content seems stale, check ETag and Cache-Control headers."],
  [305, "Use Proxy", "RFC 9110 §15.4.6", "Deprecated: the resource had to be accessed through a proxy.", "Very old servers.", "Deprecated for security reasons and ignored by browsers.", "deprecated"],
  [306, "(Unused)", "RFC 9110 §15.4.7", "Reserved; previously used in an earlier specification draft.", "Not sent by current servers.", "Not used.", "deprecated"],
  [307, "Temporary Redirect", "RFC 9110 §15.4.8", "The resource is temporarily at another URL; the client must repeat the same method and body.", "Temporary moves of API endpoints, HSTS internal redirects in browsers.", "Use when a POST must stay a POST after redirecting."],
  [308, "Permanent Redirect", "RFC 9110 §15.4.9", "The resource has a new permanent URL; the client must repeat the same method and body.", "Permanent API endpoint moves.", "The method-preserving equivalent of 301."],
  [400, "Bad Request", "RFC 9110 §15.5.1", "The server cannot process the request because it is malformed.", "Invalid JSON, missing required fields, bad query parameters, oversized cookies.", "Return a clear error body explaining which field is wrong. Validate the request body and Content-Type."],
  [401, "Unauthorized", "RFC 9110 §15.5.2", "Valid authentication credentials are missing or invalid.", "Missing, expired or malformed tokens; wrong API key.", "Send a WWW-Authenticate header. The client should authenticate or refresh its token, then retry."],
  [402, "Payment Required", "RFC 9110 §15.5.3", "Reserved for future use.", "Some APIs use it for exhausted quotas or unpaid plans by convention.", "No standard semantics; document your usage if you return it."],
  [403, "Forbidden", "RFC 9110 §15.5.4", "The server understood the request but refuses to authorise it.", "Insufficient permissions, IP blocks, CSRF failures, WAF rules.", "Re-authenticating will not help. Check roles, scopes and access policies."],
  [404, "Not Found", "RFC 9110 §15.5.5", "The server cannot find the requested resource.", "Wrong URL, deleted resource, missing route, or a resource hidden from unauthorised users.", "Check the path, trailing slashes and API version. Some APIs return 404 instead of 403 to avoid revealing a resource exists."],
  [405, "Method Not Allowed", "RFC 9110 §15.5.6", "The method is not supported for this resource.", "POST to a read-only endpoint, missing route handler for a method.", "The response must include an Allow header listing supported methods."],
  [406, "Not Acceptable", "RFC 9110 §15.5.7", "No representation matches the request's Accept headers.", "Strict Accept headers, such as asking only for XML from a JSON API.", "Relax the Accept header or add the requested format on the server."],
  [407, "Proxy Authentication Required", "RFC 9110 §15.5.8", "The client must authenticate with a proxy.", "Corporate proxies.", "Configure proxy credentials in the client or environment variables."],
  [408, "Request Timeout", "RFC 9110 §15.5.9", "The server timed out waiting for the client to send the request.", "Slow uploads, idle keep-alive connections.", "Clients may retry. Check network conditions and server read timeouts."],
  [409, "Conflict", "RFC 9110 §15.5.10", "The request conflicts with the current state of the resource.", "Duplicate unique values, version conflicts, editing a stale record.", "Explain the conflict so the client can resolve it, for example by refetching and merging."],
  [410, "Gone", "RFC 9110 §15.5.11", "The resource was intentionally removed and will not return.", "Retired API versions, deleted content.", "Unlike 404, signals permanence; search engines drop 410 URLs faster."],
  [411, "Length Required", "RFC 9110 §15.5.12", "The server requires a Content-Length header.", "Requests with a body but no length, some streaming clients.", "Send Content-Length or use a client that sets it."],
  [412, "Precondition Failed", "RFC 9110 §15.5.13", "A precondition header such as If-Match did not match.", "Optimistic concurrency with ETags.", "Refetch the resource to get the current ETag, then retry the change."],
  [413, "Content Too Large", "RFC 9110 §15.5.14", "The request body is larger than the server allows.", "Large uploads, server or proxy body-size limits (such as nginx client_max_body_size).", "Reduce the payload, upload in chunks, or raise the limit on every layer (proxy, server, framework)."],
  [414, "URI Too Long", "RFC 9110 §15.5.15", "The request URI is longer than the server will interpret.", "Huge query strings, redirect loops that append parameters.", "Move large data into a POST body."],
  [415, "Unsupported Media Type", "RFC 9110 §15.5.16", "The request body format is not supported.", "Wrong or missing Content-Type, such as sending JSON as text/plain.", "Set the correct Content-Type header, for example application/json."],
  [416, "Range Not Satisfiable", "RFC 9110 §15.5.17", "The requested byte range cannot be served.", "Range beyond the end of the file, resuming a download of a changed file.", "Check Content-Range in the response for the actual size."],
  [417, "Expectation Failed", "RFC 9110 §15.5.18", "The server cannot meet the Expect request header.", "Expect: 100-continue through servers or proxies that do not support it.", "Remove the Expect header from the client."],
  [418, "(Unused)", "RFC 9110 §15.5.19", "Reserved. Originally the “I'm a teapot” joke in RFC 2324; RFC 9110 marks it unused but reserved because it is widely implemented.", "Easter eggs and joke endpoints.", "Do not use it for real errors."],
  [421, "Misdirected Request", "RFC 9110 §15.5.20", "The request reached a server that cannot produce a response for this origin.", "HTTP/2 connection reuse across domains with different certificates.", "Clients may retry on a new connection. Check TLS certificate coverage and virtual host configuration."],
  [422, "Unprocessable Content", "RFC 9110 §15.5.21", "The request is well formed but its contents cannot be processed.", "Validation errors in otherwise valid JSON.", "Common for field-level validation errors. Return the field names and messages."],
  [423, "Locked", "RFC 4918", "WebDAV: the resource is locked.", "WebDAV locks held by another client.", "Wait for the lock to be released or obtain the lock token."],
  [424, "Failed Dependency", "RFC 4918", "WebDAV: the request failed because a previous request it depended on failed.", "Batch WebDAV operations.", "Look for the original failing operation."],
  [425, "Too Early", "RFC 8470", "The server will not process a request sent in TLS early data because it might be replayed.", "TLS 1.3 0-RTT requests to non-idempotent endpoints.", "Clients should retry after the handshake completes."],
  [426, "Upgrade Required", "RFC 9110 §15.5.22", "The client must switch to a different protocol, named in the Upgrade header.", "Servers requiring a newer protocol or WebSocket.", "Upgrade the protocol as indicated."],
  [428, "Precondition Required", "RFC 6585", "The server requires the request to be conditional.", "APIs that require If-Match to prevent lost updates.", "Fetch the resource, then send the change with If-Match: <etag>."],
  [429, "Too Many Requests", "RFC 6585", "The client sent too many requests in a given time.", "Rate limits, quotas, abuse protection.", "Respect the Retry-After header and use exponential backoff with jitter."],
  [431, "Request Header Fields Too Large", "RFC 6585", "Headers are too large, individually or in total.", "Oversized cookies, large tokens in headers.", "Clear or reduce cookies, shorten tokens, or raise header limits on the server."],
  [451, "Unavailable For Legal Reasons", "RFC 7725", "The resource is unavailable because of a legal demand.", "Court orders, government censorship, geo-legal restrictions.", "Include a Link header with rel=\"blocked-by\" identifying the blocking entity where possible."],
  [500, "Internal Server Error", "RFC 9110 §15.6.1", "The server encountered an unexpected condition.", "Unhandled exceptions, configuration errors, failing dependencies.", "Check server logs for the stack trace. Do not expose internal details in the response."],
  [501, "Not Implemented", "RFC 9110 §15.6.2", "The server does not support the functionality required, such as the request method.", "Unknown or unimplemented methods.", "Use 405 instead when the method is known but not allowed for a resource."],
  [502, "Bad Gateway", "RFC 9110 §15.6.3", "A gateway or proxy received an invalid response from the upstream server.", "Upstream crashes, wrong upstream port, protocol mismatches, upstream closing connections.", "Check that the upstream application is running and reachable from the proxy, and read the proxy error log."],
  [503, "Service Unavailable", "RFC 9110 §15.6.4", "The server is temporarily unable to handle the request.", "Maintenance, overload, no healthy instances behind a load balancer.", "Send Retry-After when the downtime is known. Clients should back off and retry."],
  [504, "Gateway Timeout", "RFC 9110 §15.6.5", "A gateway or proxy did not get a timely response from the upstream server.", "Slow database queries, long-running requests, upstream timeouts shorter than the work.", "Speed up the upstream work, move it to a background job, or align timeouts across layers."],
  [505, "HTTP Version Not Supported", "RFC 9110 §15.6.6", "The server does not support the HTTP version used in the request.", "Very old or very new protocol versions.", "Use a supported HTTP version."],
  [506, "Variant Also Negotiates", "RFC 2295", "A content negotiation configuration error on the server.", "Misconfigured transparent content negotiation.", "A server configuration problem."],
  [507, "Insufficient Storage", "RFC 4918", "WebDAV: the server cannot store the representation needed to complete the request.", "Full disks or storage quotas.", "Free space or raise the quota."],
  [508, "Loop Detected", "RFC 5842", "WebDAV: the server detected an infinite loop while processing the request.", "Circular WebDAV bindings.", "Fix the binding structure."],
  [510, "Not Extended", "RFC 2774", "Further extensions to the request are required.", "The HTTP Extension Framework, which saw little use.", "Obsoleted; the RFC is historic. Avoid using it.", "deprecated"],
  [511, "Network Authentication Required", "RFC 6585", "The client must authenticate to gain network access.", "Captive portals on public Wi-Fi.", "Open a browser to sign in to the network. APIs should not return it."],
  [444, "No Response", "nginx", "nginx closed the connection without sending a response.", "nginx rules that drop unwanted requests.", "Only appears in nginx logs; the client sees a closed connection.", "unofficial"],
  [499, "Client Closed Request", "nginx", "nginx logged that the client closed the connection before the response was sent.", "Users navigating away, client timeouts shorter than server processing.", "Check client timeouts and slow endpoints. Not sent to clients.", "unofficial"],
  [520, "Web Server Returned an Unknown Error", "Cloudflare", "The origin returned an empty, unknown or unexpected response to Cloudflare.", "Origin crashes, oversized headers, connection resets.", "Check origin server logs and response headers.", "unofficial"],
  [521, "Web Server Is Down", "Cloudflare", "The origin refused the connection from Cloudflare.", "Origin offline, firewall blocking Cloudflare IP ranges.", "Make sure the origin is running and allows Cloudflare's IP ranges.", "unofficial"],
  [522, "Connection Timed Out", "Cloudflare", "Cloudflare could not complete a TCP connection to the origin.", "Overloaded origin, firewall dropping packets, wrong origin IP.", "Check origin reachability and DNS records.", "unofficial"],
  [523, "Origin Is Unreachable", "Cloudflare", "Cloudflare could not reach the origin server.", "Incorrect DNS records, routing problems.", "Verify the origin IP in DNS settings.", "unofficial"],
  [524, "A Timeout Occurred", "Cloudflare", "Cloudflare connected to the origin but did not get an HTTP response in time (100 seconds by default).", "Long-running requests on the origin.", "Move long work to background jobs or stream progress.", "unofficial"],
  [525, "SSL Handshake Failed", "Cloudflare", "The TLS handshake between Cloudflare and the origin failed.", "No certificate or incompatible TLS settings on the origin.", "Install a valid certificate on the origin and check cipher support.", "unofficial"],
  [526, "Invalid SSL Certificate", "Cloudflare", "Cloudflare could not validate the origin's certificate (Full strict mode).", "Expired, self-signed or mismatched origin certificates.", "Use a valid certificate or a Cloudflare Origin CA certificate.", "unofficial"],
];

export const httpStatuses: HttpStatus[] = rows
  .map(([code, name, source, meaning, causes, guidance, status = "standard"]) => ({ code, name, source, meaning, causes, guidance, status }))
  .sort((a, b) => a.code - b.code);

export const httpClasses = [
  { id: "1", label: "1xx Informational" },
  { id: "2", label: "2xx Success" },
  { id: "3", label: "3xx Redirection" },
  { id: "4", label: "4xx Client error" },
  { id: "5", label: "5xx Server error" },
] as const;

export function searchStatuses(query: string, group: string) {
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
  return httpStatuses.filter((status) => (group === "all" || String(status.code)[0] === group)
    && terms.every((term) => `${status.code} ${status.name} ${status.meaning} ${status.causes} ${status.source}`.toLowerCase().includes(term)));
}
