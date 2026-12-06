import {
  ArrowLeftRight, Binary, Blend, Braces, CalendarClock, CodeXml, Database, Diff, FileBraces, FileCode, FileDiff,
  FileSpreadsheet, FileText, FileType, FingerprintPattern, GitCompare, Hash, KeySquare, Layers, Link2, ListChecks,
  Network, Palette, Regex, Ruler, ScanText, SquareDashed, Terminal, Timer, Users, type LucideIcon,
} from "lucide-react";

export const developerGroups = ["JSON & Data", "Encoding & Security", "Code & Formatting", "API & Frontend", "Generators"] as const;
export type DeveloperGroup = (typeof developerGroups)[number];

export type DeveloperTool = {
  id: string;
  slug: string;
  name: string;
  group: DeveloperGroup;
  icon: LucideIcon;
  description: string;
  seoTitle: string;
  seoDescription: string;
  keywords: string;
  /** Shown first in the toolkit start list (editorial choice, not usage data). */
  popular?: boolean;
  related: string[];
};

export const developerToolkitPath = "/tools/developer/toolkit";
export const developerPath = (slug: string) => `/tools/developer/${slug}`;

export const developerTools: DeveloperTool[] = [
  // JSON & Data
  {
    id: "json-formatter", slug: "json-formatter", name: "JSON Formatter & Validator", group: "JSON & Data", icon: Braces, popular: true,
    description: "Beautify, minify and validate JSON with a tree view, key sorting and exact handling of large numbers.",
    seoTitle: "JSON Formatter & Validator Online – Beautify, Minify, Tree View",
    seoDescription: "Format, validate and minify JSON online. See syntax errors by line, explore a collapsible tree, sort keys and keep large integers exact. Runs in your browser.",
    keywords: "json beautifier json validator json lint json viewer minify pretty print tree",
    related: ["json-compare", "json-to-typescript", "json-yaml-converter", "json-csv-converter"],
  },
  {
    id: "json-compare", slug: "json-compare", name: "JSON Compare", group: "JSON & Data", icon: GitCompare, popular: true,
    description: "Compare two JSON documents structurally and see added, removed, changed and retyped values by path.",
    seoTitle: "JSON Compare Online – Structural JSON Diff Tool",
    seoDescription: "Compare two JSON files by structure, not text. Find added, removed and changed keys, type changes and array differences with paths. Export a difference report.",
    keywords: "json diff compare json objects structural difference json delta",
    related: ["api-response-compare", "json-formatter", "code-diff-checker", "json-to-typescript"],
  },
  {
    id: "json-to-typescript", slug: "json-to-typescript", name: "JSON to TypeScript", group: "JSON & Data", icon: FileType,
    description: "Generate TypeScript interfaces or type aliases from JSON samples, with optional fields and union types inferred.",
    seoTitle: "JSON to TypeScript Converter – Generate Interfaces Online",
    seoDescription: "Convert JSON to TypeScript interfaces or types. Infers nested objects, arrays, optional properties and union types from your sample. Free and browser-based.",
    keywords: "json to ts json to interface typescript types generator quicktype",
    related: ["json-formatter", "json-compare", "api-response-compare", "mock-data-generator"],
  },
  {
    id: "json-csv-converter", slug: "json-csv-converter", name: "JSON ⇄ CSV Converter", group: "JSON & Data", icon: FileSpreadsheet,
    description: "Convert JSON arrays to CSV and CSV to JSON with nested object flattening, delimiter options and type control.",
    seoTitle: "JSON to CSV & CSV to JSON Converter Online",
    seoDescription: "Convert JSON to CSV and CSV to JSON in your browser. Flatten nested objects, choose delimiters, keep leading zeros and block spreadsheet formula injection.",
    keywords: "json to csv csv to json convert flatten nested spreadsheet export",
    related: ["json-formatter", "json-yaml-converter", "excel-csv-cleaner", "mock-data-generator"],
  },
  {
    id: "json-yaml-converter", slug: "json-yaml-converter", name: "JSON ⇄ YAML Converter", group: "JSON & Data", icon: FileBraces,
    description: "Convert JSON to YAML and YAML to JSON with safe parsing, validation and indentation control.",
    seoTitle: "JSON to YAML & YAML to JSON Converter Online",
    seoDescription: "Convert JSON to YAML and YAML to JSON safely in your browser. Validates syntax, limits aliases, rejects custom tags and reports values JSON cannot represent.",
    keywords: "yaml to json json to yaml converter validate kubernetes docker compose config",
    related: ["json-formatter", "json-csv-converter", "xml-formatter", "json-compare"],
  },
  {
    id: "xml-formatter", slug: "xml-formatter", name: "XML Formatter & Validator", group: "JSON & Data", icon: FileCode,
    description: "Format, minify and check XML well-formedness without expanding entities or loading external resources.",
    seoTitle: "XML Formatter & Validator Online – Pretty Print and Minify XML",
    seoDescription: "Format and minify XML, and check that it is well formed, with line and column errors. External entities are never resolved and mixed content is kept as written.",
    keywords: "xml beautifier pretty print xml validator well-formed minify xml viewer",
    related: ["html-formatter", "json-yaml-converter", "json-formatter", "code-diff-checker"],
  },
  // Encoding & Security
  {
    id: "base64-converter", slug: "base64-converter", name: "Base64 Encoder & Decoder", group: "Encoding & Security", icon: Binary, popular: true,
    description: "Encode and decode Base64 and Base64URL text with UTF-8 support, and convert files to and from Base64.",
    seoTitle: "Base64 Encode & Decode Online – Base64URL and UTF-8",
    seoDescription: "Encode text to Base64 or Base64URL and decode it back with full UTF-8 support. Convert files to Base64 and download decoded data. Invalid input is reported.",
    keywords: "base64 encode decode base64url atob btoa utf-8 file to base64",
    related: ["jwt-decoder", "url-encoder-decoder", "hash-generator", "image-base64"],
  },
  {
    id: "jwt-decoder", slug: "jwt-decoder", name: "JWT Decoder", group: "Encoding & Security", icon: KeySquare, popular: true,
    description: "Decode JSON Web Token headers and claims, with readable timestamps and expiry status. Decoding only — no verification.",
    seoTitle: "JWT Decoder Online – Decode JSON Web Token Claims",
    seoDescription: "Decode a JWT header and payload, read iss, sub, aud, iat, nbf and exp as dates and see whether it has expired. Tokens stay in your browser and are never stored.",
    keywords: "jwt decode json web token parser claims exp iat bearer token inspect",
    related: ["base64-converter", "hmac-generator", "timestamp-converter", "json-formatter"],
  },
  {
    id: "url-encoder-decoder", slug: "url-encoder-decoder", name: "URL Encoder & Decoder", group: "Encoding & Security", icon: Link2,
    description: "Percent-encode and decode URLs and components, and parse or build query strings with repeated parameters.",
    seoTitle: "URL Encoder & Decoder Online – Encode Query Strings",
    seoDescription: "Encode and decode URL components and full URLs, parse query strings into parameters and build new ones. Handles Unicode and repeated keys correctly.",
    keywords: "url encode decode percent encoding encodeURIComponent query string parser",
    related: ["base64-converter", "curl-builder", "jwt-decoder", "http-status-codes"],
  },
  {
    id: "hash-generator", slug: "hash-generator", name: "Hash Generator", group: "Encoding & Security", icon: Hash,
    description: "Generate SHA-256, SHA-384, SHA-512 and legacy SHA-1 hashes of text or files, and compare checksums.",
    seoTitle: "SHA-256 Hash Generator & Checksum Checker Online",
    seoDescription: "Calculate SHA-256, SHA-384, SHA-512 and SHA-1 hashes of text or files in your browser with Web Crypto. Output hex or Base64 and verify a download checksum.",
    keywords: "sha256 sha512 sha1 hash checksum verify file hash generator web crypto",
    related: ["hmac-generator", "base64-converter", "uuid-generator", "password-generator"],
  },
  {
    id: "hmac-generator", slug: "hmac-generator", name: "HMAC Generator", group: "Encoding & Security", icon: FingerprintPattern,
    description: "Create HMAC-SHA256, SHA-384 and SHA-512 signatures for webhook and API testing. Keys are never stored.",
    seoTitle: "HMAC Generator Online – HMAC-SHA256 Signature Tool",
    seoDescription: "Generate HMAC-SHA256, HMAC-SHA384 and HMAC-SHA512 signatures with Web Crypto to test webhooks and APIs. Hex and Base64 output. Secret keys stay in your browser.",
    keywords: "hmac sha256 signature webhook verify generate hmac online api signing",
    related: ["hash-generator", "jwt-decoder", "base64-converter", "curl-builder"],
  },
  // Code & Formatting
  {
    id: "regex-tester", slug: "regex-tester", name: "Regex Tester", group: "Code & Formatting", icon: Regex, popular: true,
    description: "Test JavaScript regular expressions with live match highlighting, capture groups and replace preview.",
    seoTitle: "Regex Tester Online – JavaScript Regular Expression Tester",
    seoDescription: "Test JavaScript regular expressions with match highlighting, numbered and named capture groups, flags and a replace preview. Runs safely in a time-limited worker.",
    keywords: "regex tester regexp javascript regular expression match capture groups replace",
    related: ["code-diff-checker", "json-formatter", "url-encoder-decoder", "duplicate-lines"],
  },
  {
    id: "sql-formatter", slug: "sql-formatter", name: "SQL Formatter", group: "Code & Formatting", icon: Database,
    description: "Format SQL for standard SQL, MySQL, PostgreSQL, SQLite and SQL Server with keyword case and indentation options.",
    seoTitle: "SQL Formatter Online – Beautify MySQL, PostgreSQL & SQL Server",
    seoDescription: "Format and beautify SQL queries for MySQL, PostgreSQL, SQLite, SQL Server and standard SQL. Set keyword case and indentation. Queries are never run.",
    keywords: "sql beautifier format sql query pretty print mysql postgres tsql sqlite",
    related: ["code-diff-checker", "mock-data-generator", "javascript-formatter", "json-formatter"],
  },
  {
    id: "html-formatter", slug: "html-formatter", name: "HTML Formatter", group: "Code & Formatting", icon: CodeXml,
    description: "Beautify HTML with Prettier, including embedded CSS and JavaScript, without rendering or running the code.",
    seoTitle: "HTML Formatter Online – Beautify HTML with Prettier",
    seoDescription: "Format HTML online using Prettier with whitespace-sensitive rules. Embedded style and script blocks are formatted too. Your markup is never rendered or executed.",
    keywords: "html beautifier format html prettier pretty print markup indent",
    related: ["css-formatter", "javascript-formatter", "markdown-preview", "xml-formatter"],
  },
  {
    id: "css-formatter", slug: "css-formatter", name: "CSS Formatter & Minifier", group: "Code & Formatting", icon: Palette,
    description: "Beautify CSS with Prettier or minify it safely by removing comments and collapsible whitespace.",
    seoTitle: "CSS Formatter & Minifier Online – Beautify or Minify CSS",
    seoDescription: "Format CSS with Prettier or minify it by removing comments and extra whitespace. Strings and significant spaces are kept. Runs in a browser worker.",
    keywords: "css beautifier css minifier format css prettify compress stylesheet",
    related: ["html-formatter", "css-gradient-generator", "css-box-shadow-generator", "css-unit-converter"],
  },
  {
    id: "javascript-formatter", slug: "javascript-formatter", name: "JavaScript Formatter", group: "Code & Formatting", icon: ScanText,
    description: "Format JavaScript, JSX and TypeScript with Prettier. Code is parsed as text and never executed.",
    seoTitle: "JavaScript Formatter Online – Beautify JS & TypeScript with Prettier",
    seoDescription: "Beautify JavaScript, JSX and TypeScript using Prettier in your browser. Choose indentation, semicolons and quotes. Your code is parsed, never run.",
    keywords: "javascript beautifier js formatter prettier typescript jsx format code",
    related: ["html-formatter", "css-formatter", "code-diff-checker", "json-formatter"],
  },
  {
    id: "code-diff-checker", slug: "code-diff-checker", name: "Code Diff Checker", group: "Code & Formatting", icon: FileDiff, popular: true,
    description: "Compare two versions of code side by side or unified, ignore indentation changes and export a patch.",
    seoTitle: "Code Diff Checker Online – Compare Code Side by Side",
    seoDescription: "Compare two code files side by side or in unified view with line numbers. Ignore indentation, see added and removed lines and export a unified diff patch.",
    keywords: "diff checker compare code text diff side by side unified patch git diff",
    related: ["json-compare", "text-compare", "javascript-formatter", "regex-tester"],
  },
  {
    id: "markdown-preview", slug: "markdown-preview", name: "Markdown Preview", group: "Code & Formatting", icon: FileText,
    description: "Write GitHub-flavoured Markdown with a live, sanitized preview, then export Markdown or HTML.",
    seoTitle: "Markdown Preview Online – Live GitHub-Flavoured Markdown Editor",
    seoDescription: "Write Markdown with a live preview of tables, code blocks, task lists and headings. Export Markdown or sanitized HTML. External images load only when you allow them.",
    keywords: "markdown editor preview gfm readme github markdown to html",
    related: ["html-formatter", "code-diff-checker", "word-counter", "lorem-ipsum"],
  },
  // API & Frontend
  {
    id: "api-response-compare", slug: "api-response-compare", name: "API Response Compare", group: "API & Frontend", icon: ArrowLeftRight,
    description: "Compare two API JSON responses and flag potential breaking changes such as removed fields and type changes.",
    seoTitle: "API Response Compare – Detect Breaking Changes in JSON",
    seoDescription: "Compare two API JSON responses to find added, removed and changed fields and type changes. Highlights potential breaking changes with a downloadable report.",
    keywords: "api diff response comparison breaking changes json schema regression contract",
    related: ["json-compare", "json-to-typescript", "http-status-codes", "curl-builder"],
  },
  {
    id: "http-status-codes", slug: "http-status-codes", name: "HTTP Status Codes", group: "API & Frontend", icon: Network,
    description: "Searchable HTTP status code reference with meanings, common causes and practical guidance.",
    seoTitle: "HTTP Status Codes List – Meanings, Causes & Fixes",
    seoDescription: "Searchable reference of HTTP status codes from 1xx to 5xx with RFC 9110 meanings, common causes and practical guidance. Unofficial vendor codes are labelled.",
    keywords: "http status codes 404 500 403 401 502 503 response codes list rfc 9110",
    related: ["curl-builder", "api-response-compare", "url-encoder-decoder", "jwt-decoder"],
  },
  {
    id: "curl-builder", slug: "curl-builder", name: "cURL Command Builder", group: "API & Frontend", icon: Terminal,
    description: "Build cURL commands with method, headers, query parameters, JSON or form bodies and authentication.",
    seoTitle: "cURL Command Builder Online – Generate curl Requests",
    seoDescription: "Build cURL commands with headers, query parameters, JSON or form bodies, bearer tokens and basic auth. Correct shell escaping for POSIX shells and PowerShell.",
    keywords: "curl generator curl builder http request command line api testing headers",
    related: ["http-status-codes", "url-encoder-decoder", "api-response-compare", "base64-converter"],
  },
  {
    id: "css-unit-converter", slug: "css-unit-converter", name: "CSS Unit Converter", group: "API & Frontend", icon: Ruler,
    description: "Convert between px, rem, em, vw, vh and % using your own root, parent and viewport sizes.",
    seoTitle: "CSS Unit Converter – px to rem, em, vw, vh & Percent",
    seoDescription: "Convert CSS units between px, rem, em, vw, vh and percent. Set the root font size, parent font size, viewport and reference dimension for accurate results.",
    keywords: "px to rem rem to px css units converter em vw vh percentage calculator",
    related: ["css-gradient-generator", "css-box-shadow-generator", "css-formatter", "percentage"],
  },
  {
    id: "css-gradient-generator", slug: "css-gradient-generator", name: "CSS Gradient Generator", group: "API & Frontend", icon: Blend,
    description: "Design linear, radial and conic CSS gradients with multiple colour stops and a live preview.",
    seoTitle: "CSS Gradient Generator – Linear, Radial & Conic Gradients",
    seoDescription: "Create linear, radial and conic CSS gradients with multiple colour stops, positions and angles. Live preview and copy-ready CSS. Free and browser-based.",
    keywords: "css gradient generator linear-gradient radial-gradient conic-gradient background colors",
    related: ["css-box-shadow-generator", "css-unit-converter", "css-formatter", "html-formatter"],
  },
  {
    id: "css-box-shadow-generator", slug: "css-box-shadow-generator", name: "CSS Box Shadow Generator", group: "API & Frontend", icon: SquareDashed,
    description: "Build layered CSS box shadows with offsets, blur, spread, colour, opacity and inset options.",
    seoTitle: "CSS Box Shadow Generator – Layered and Inset Shadows",
    seoDescription: "Create CSS box shadows with multiple layers, offsets, blur, spread, colour, opacity and inset shadows. Live preview and copy-ready CSS.",
    keywords: "box-shadow generator css shadow layered shadows inset elevation",
    related: ["css-gradient-generator", "css-unit-converter", "css-formatter", "html-formatter"],
  },
  // Generators
  {
    id: "uuid-generator", slug: "uuid-generator", name: "UUID Generator", group: "Generators", icon: Layers, popular: true,
    description: "Generate UUID v4 and time-ordered UUID v7 values in bulk with secure randomness, and export them as TXT or CSV.",
    seoTitle: "UUID Generator Online – Bulk UUID v4 and v7",
    seoDescription: "Generate random UUID v4 or time-ordered UUID v7 values in bulk using the browser's cryptographically secure random generator. Copy or export TXT and CSV.",
    keywords: "uuid generator guid v4 v7 bulk random unique id crypto randomUUID",
    related: ["mock-data-generator", "hash-generator", "password-generator", "timestamp-converter"],
  },
  {
    id: "mock-data-generator", slug: "mock-data-generator", name: "Mock Data Generator", group: "Generators", icon: Users,
    description: "Generate fictional test datasets with custom fields and export them as JSON, CSV or SQL INSERT statements.",
    seoTitle: "Mock Data Generator – Fake JSON, CSV & SQL Test Data",
    seoDescription: "Generate synthetic test data with names, emails, IDs, prices, dates and more. Seeded and repeatable, exported as JSON, CSV or SQL INSERT. Fictional records only.",
    keywords: "mock data generator fake data test data json csv sql seed dummy records",
    related: ["uuid-generator", "json-csv-converter", "json-to-typescript", "sql-formatter"],
  },
  {
    id: "cron-builder", slug: "cron-builder", name: "Cron Expression Builder", group: "Generators", icon: CalendarClock,
    description: "Build and explain standard five-field cron expressions and preview the next run times in any timezone.",
    seoTitle: "Cron Expression Builder & Explainer – Next Run Times",
    seoDescription: "Build standard 5-field cron expressions, read them in plain English and preview the next run times in any timezone, with daylight saving changes handled.",
    keywords: "cron expression generator crontab builder schedule explain next run timezone",
    related: ["timestamp-converter", "time-converter", "uuid-generator", "http-status-codes"],
  },
  {
    id: "timestamp-converter", slug: "timestamp-converter", name: "Unix Timestamp Converter", group: "Generators", icon: Timer,
    description: "Convert Unix timestamps in seconds or milliseconds to dates, and dates to timestamps, across timezones.",
    seoTitle: "Unix Timestamp Converter – Epoch to Date and Back",
    seoDescription: "Convert Unix epoch timestamps in seconds, milliseconds, microseconds or nanoseconds to ISO 8601, UTC and local time, and convert dates in any timezone to timestamps.",
    keywords: "unix timestamp epoch converter seconds milliseconds iso 8601 date to timestamp",
    related: ["cron-builder", "time-converter", "jwt-decoder", "date-difference"],
  },
];

export const developerToolIds = new Set(developerTools.map(({ id }) => id));

export function developerToolBySlug(slug: string) {
  return developerTools.find((tool) => tool.slug === slug);
}

export const developerPopularWorkflows = [
  { title: "Debug an API response", description: "Format the payload, compare it with the previous version and generate TypeScript types.", tools: ["json-formatter", "api-response-compare", "json-to-typescript"], icon: Braces },
  { title: "Inspect an auth problem", description: "Decode the JWT, check its expiry against UTC and verify a webhook HMAC.", tools: ["jwt-decoder", "timestamp-converter", "hmac-generator"], icon: KeySquare },
  { title: "Prepare test data", description: "Generate fictional records, convert them to CSV and create unique IDs.", tools: ["mock-data-generator", "json-csv-converter", "uuid-generator"], icon: ListChecks },
  { title: "Review a code change", description: "Format both versions first so the diff shows only real changes.", tools: ["javascript-formatter", "code-diff-checker", "sql-formatter"], icon: Diff },
];
