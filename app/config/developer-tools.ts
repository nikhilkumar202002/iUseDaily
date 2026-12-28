import {
  ArrowLeftRight, Binary, Blend, Braces, CalendarClock, CodeXml, Database, Diff, FileBraces, FileCode, FileDiff,
  FileSpreadsheet, FileText, FileType, FingerprintPattern, GitCompare, Hash, KeySquare, Layers, Link2, ListChecks,
  Network, Palette, Regex, Ruler, ScanText, SquareDashed, Terminal, Timer, Users, type LucideIcon,
} from "lucide-react";
import type { ToolSeoDetails } from "./tool-seo";

export const developerGroups = ["JSON & Data", "Encoding & Security", "Code & Formatting", "API & Frontend", "Generators"] as const;
export type DeveloperGroup = (typeof developerGroups)[number];

export type DeveloperTool = {
  id: string;
  slug: string;
  name: string;
  group: DeveloperGroup;
  icon: LucideIcon;
  description: string;
  cardSummary: string;
  directoryDescription: readonly [string, string, string];
  seoTitle: string;
  seoDescription: string;
  seoDetails?: ToolSeoDetails;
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
    cardSummary: "Format, minify and validate JSON.",
    directoryDescription: [
      "Format or minify JSON.",
      "Validate syntax and flag errors.",
      "Explore nested data in a tree.",
    ],
    seoTitle: "JSON Formatter Online – Beautify & Validate",
    seoDescription: "Format and validate JSON online. Find syntax errors by line and column, inspect a tree, minify or sort keys and keep large integers exact.",
    seoDetails: {
      audience: "Software developers and students",
      features: ["JSON formatting and validation", "Tree view", "Large integer preservation"],
    },
    keywords: "json beautifier json validator json lint json viewer minify pretty print tree",
    related: ["json-compare", "api-response-compare", "json-to-typescript", "json-csv-converter"],
  },
  {
    id: "json-compare", slug: "json-compare", name: "JSON Compare", group: "JSON & Data", icon: GitCompare, popular: true,
    description: "Compare two JSON documents structurally and see added, removed, changed and retyped values by path.",
    cardSummary: "Find changed fields in JSON.",
    directoryDescription: [
      "Compare two JSON documents.",
      "See what was added or removed.",
      "Find changed values by path.",
    ],
    seoTitle: "JSON Compare – Structural JSON Diff Online",
    seoDescription: "Compare two JSON files by structure, not text. Find added, removed and changed keys, type changes and array differences with paths. Export a difference report.",
    keywords: "json diff compare json objects structural difference json delta",
    related: ["api-response-compare", "json-formatter", "code-diff-checker", "json-to-typescript"],
  },
  {
    id: "json-to-typescript", slug: "json-to-typescript", name: "JSON to TypeScript", group: "JSON & Data", icon: FileType,
    description: "Generate TypeScript interfaces or type aliases from JSON samples, with optional fields and union types inferred.",
    cardSummary: "Generate TypeScript types from JSON.",
    directoryDescription: [
      "Turn sample JSON into types.",
      "Generate interfaces or type aliases.",
      "Infer optional fields and unions.",
    ],
    seoTitle: "JSON to TypeScript – Generate Interfaces",
    seoDescription: "Convert JSON to TypeScript interfaces or types. Infers nested objects, arrays, optional properties and union types from your sample. Free and browser-based.",
    keywords: "json to ts json to interface typescript types generator quicktype",
    related: ["json-formatter", "json-compare", "api-response-compare", "mock-data-generator"],
  },
  {
    id: "json-csv-converter", slug: "json-csv-converter", name: "JSON ⇄ CSV Converter", group: "JSON & Data", icon: FileSpreadsheet,
    description: "Convert JSON arrays to CSV and CSV to JSON with nested object flattening, delimiter options and type control.",
    cardSummary: "Convert JSON arrays to CSV and back.",
    directoryDescription: [
      "Convert between JSON and CSV.",
      "Flatten nested JSON objects.",
      "Choose a CSV delimiter.",
    ],
    seoTitle: "JSON to CSV & CSV to JSON Converter Online",
    seoDescription: "Convert CSV to JSON or turn JSON arrays into spreadsheet-ready CSV. Flatten nested objects, choose delimiters and retain leading zeros in your browser.",
    keywords: "json to csv csv to json convert flatten nested spreadsheet export",
    related: ["json-formatter", "json-yaml-converter", "excel-csv-cleaner", "mock-data-generator"],
  },
  {
    id: "json-yaml-converter", slug: "json-yaml-converter", name: "JSON ⇄ YAML Converter", group: "JSON & Data", icon: FileBraces,
    description: "Convert JSON to YAML and YAML to JSON with safe parsing, validation and indentation control.",
    cardSummary: "Convert between JSON and YAML.",
    directoryDescription: [
      "Convert JSON to YAML and back.",
      "Check input syntax.",
      "Set the output indentation.",
    ],
    seoTitle: "JSON to YAML & YAML to JSON Converter Online",
    seoDescription: "Convert JSON to YAML and YAML to JSON safely in your browser. Validates syntax, limits aliases, rejects custom tags and reports values JSON cannot represent.",
    keywords: "yaml to json json to yaml converter validate kubernetes docker compose config",
    related: ["json-formatter", "json-csv-converter", "xml-formatter", "json-compare"],
  },
  {
    id: "xml-formatter", slug: "xml-formatter", name: "XML Formatter & Validator", group: "JSON & Data", icon: FileCode,
    description: "Format, minify and check XML well-formedness without expanding entities or loading external resources.",
    cardSummary: "Format, minify and validate XML.",
    directoryDescription: [
      "Format or minify XML.",
      "Check that tags are well formed.",
      "Inspect the document structure.",
    ],
    seoTitle: "XML Formatter & Validator – Pretty Print XML",
    seoDescription: "Format and minify XML, and check that it is well formed, with line and column errors. External entities are never resolved and mixed content is kept as written.",
    keywords: "xml beautifier pretty print xml validator well-formed minify xml viewer",
    related: ["html-formatter", "json-yaml-converter", "json-formatter", "code-diff-checker"],
  },
  // Encoding & Security
  {
    id: "base64-converter", slug: "base64-converter", name: "Base64 Encoder & Decoder", group: "Encoding & Security", icon: Binary, popular: true,
    description: "Encode and decode Base64 and Base64URL text with UTF-8 support, and convert files to and from Base64.",
    cardSummary: "Encode and decode Base64 or Base64URL.",
    directoryDescription: [
      "Encode or decode Base64 text.",
      "Switch to Base64URL for URLs.",
      "Convert files to and from Base64.",
    ],
    seoTitle: "Base64 Encoder & Decoder – UTF-8 & Base64URL",
    seoDescription: "Encode text or files to Base64 or Base64URL and decode Base64 back to text or a download. Full UTF-8 support keeps non-ASCII characters readable.",
    keywords: "base64 encode decode base64url atob btoa utf-8 file to base64",
    related: ["jwt-decoder", "url-encoder-decoder", "hash-generator", "image-base64"],
  },
  {
    id: "jwt-decoder", slug: "jwt-decoder", name: "JWT Decoder", group: "Encoding & Security", icon: KeySquare, popular: true,
    description: "Decode JSON Web Token headers and claims, with readable timestamps and expiry status. Decoding only — no verification.",
    cardSummary: "Read JWT claims and expiry.",
    directoryDescription: [
      "Read JWT headers and claims.",
      "Translate timestamps into dates.",
      "Check when a token expires.",
    ],
    seoTitle: "JWT Decoder Online – Inspect Token Claims",
    seoDescription: "Decode a JWT online to inspect its header, payload and expiry in your browser. Read formatted claims and UTC timestamps. Signatures stay unverified.",
    keywords: "jwt decode json web token parser claims exp iat bearer token inspect",
    related: ["timestamp-converter", "base64-converter", "json-formatter", "http-status-codes"],
  },
  {
    id: "url-encoder-decoder", slug: "url-encoder-decoder", name: "URL Encoder & Decoder", group: "Encoding & Security", icon: Link2,
    description: "Percent-encode and decode URLs and components, and parse or build query strings with repeated parameters.",
    cardSummary: "Encode URLs and parse query strings.",
    directoryDescription: [
      "Encode or decode URL characters.",
      "Break a query into parameters.",
      "Build queries with repeated keys.",
    ],
    seoTitle: "URL Encoder & Decoder – Encode Query Strings",
    seoDescription: "Encode or decode a URL, escape special characters with percent encoding, and parse or build query strings with Unicode and repeated keys.",
    keywords: "url encode decode percent encoding encodeURIComponent query string parser",
    related: ["base64-converter", "curl-builder", "jwt-decoder", "http-status-codes"],
  },
  {
    id: "hash-generator", slug: "hash-generator", name: "Hash Generator", group: "Encoding & Security", icon: Hash,
    description: "Generate SHA-256, SHA-384, SHA-512 and legacy SHA-1 hashes of text or files, and compare checksums.",
    cardSummary: "Generate and compare file checksums.",
    directoryDescription: [
      "Generate hashes for text or files.",
      "Choose SHA-256, SHA-512 and more.",
      "Compare the result with a checksum.",
    ],
    seoTitle: "Online Hash Generator – SHA-256 & Checksums",
    seoDescription: "Generate SHA-256, SHA-384, SHA-512 or SHA-1 hashes from text and files in your browser. Copy a hex or Base64 hash or compare a download checksum.",
    keywords: "sha256 sha512 sha1 hash checksum verify file hash generator web crypto",
    related: ["hmac-generator", "base64-converter", "uuid-generator", "password-generator"],
  },
  {
    id: "hmac-generator", slug: "hmac-generator", name: "HMAC Generator", group: "Encoding & Security", icon: FingerprintPattern,
    description: "Create HMAC-SHA256, SHA-384 and SHA-512 signatures for webhook and API testing. Keys are never stored.",
    cardSummary: "Generate HMACs for webhook testing.",
    directoryDescription: [
      "Generate HMACs for webhook tests.",
      "Choose SHA-256, SHA-384 or SHA-512.",
      "Use your own key and message.",
    ],
    seoTitle: "HMAC Generator – HMAC-SHA256 Signatures",
    seoDescription: "Generate HMAC-SHA256, HMAC-SHA384 and HMAC-SHA512 signatures with Web Crypto to test webhooks and APIs. Hex and Base64 output. Secret keys stay in your browser.",
    keywords: "hmac sha256 signature webhook verify generate hmac online api signing",
    related: ["hash-generator", "jwt-decoder", "base64-converter", "curl-builder"],
  },
  // Code & Formatting
  {
    id: "regex-tester", slug: "regex-tester", name: "Regex Tester", group: "Code & Formatting", icon: Regex, popular: true,
    description: "Test JavaScript regular expressions with live match highlighting, capture groups and replace preview.",
    cardSummary: "Test JavaScript regex and capture groups.",
    directoryDescription: [
      "Test JavaScript regex patterns.",
      "See matches and capture groups.",
      "Preview replacement text.",
    ],
    seoTitle: "Online Regex Tester – JavaScript Patterns",
    seoDescription: "Use this regular expression tester to validate JavaScript regex syntax, highlight matches and capture groups, and preview replacements.",
    keywords: "regex tester regexp javascript regular expression match capture groups replace",
    related: ["code-diff-checker", "json-formatter", "url-encoder-decoder", "duplicate-lines"],
  },
  {
    id: "sql-formatter", slug: "sql-formatter", name: "SQL Formatter", group: "Code & Formatting", icon: Database,
    description: "Format SQL for standard SQL, MySQL, PostgreSQL, SQLite and SQL Server with keyword case and indentation options.",
    cardSummary: "Format MySQL, PostgreSQL and other SQL.",
    directoryDescription: [
      "Format queries for your SQL dialect.",
      "Adjust keyword case.",
      "Set your preferred indentation.",
    ],
    seoTitle: "SQL Formatter – Beautify MySQL & PostgreSQL",
    seoDescription: "Format and beautify SQL queries for MySQL, PostgreSQL, SQLite, SQL Server and standard SQL. Set keyword case and indentation. Queries are never run.",
    keywords: "sql beautifier format sql query pretty print mysql postgres tsql sqlite",
    related: ["code-diff-checker", "mock-data-generator", "javascript-formatter", "json-formatter"],
  },
  {
    id: "html-formatter", slug: "html-formatter", name: "HTML Formatter", group: "Code & Formatting", icon: CodeXml,
    description: "Beautify HTML with Prettier, including embedded CSS and JavaScript, without rendering or running the code.",
    cardSummary: "Beautify HTML with Prettier.",
    directoryDescription: [
      "Beautify HTML with Prettier.",
      "Format embedded CSS and JavaScript.",
      "Copy the formatted source.",
    ],
    seoTitle: "HTML Formatter Online – Beautify HTML Code",
    seoDescription: "Format HTML code with a browser-based HTML beautifier. Prettier reindents markup and formats embedded CSS and JavaScript without executing it.",
    keywords: "html beautifier format html prettier pretty print markup indent",
    related: ["css-formatter", "javascript-formatter", "markdown-preview", "xml-formatter"],
  },
  {
    id: "css-formatter", slug: "css-formatter", name: "CSS Formatter & Minifier", group: "Code & Formatting", icon: Palette,
    description: "Beautify CSS with Prettier or minify it safely by removing comments and collapsible whitespace.",
    cardSummary: "Format and minify CSS.",
    directoryDescription: [
      "Format CSS for easier reading.",
      "Minify styles for a smaller file.",
      "Remove unnecessary whitespace.",
    ],
    seoTitle: "CSS Beautifier Online – Format or Minify CSS",
    seoDescription: "Format CSS online with Prettier or minify a stylesheet in your browser. Try a sample and find parser errors before copying or downloading.",
    keywords: "css beautifier css minifier format css prettify compress stylesheet",
    related: ["code-diff-checker", "html-formatter", "css-unit-converter", "css-gradient-generator"],
  },
  {
    id: "javascript-formatter", slug: "javascript-formatter", name: "JavaScript Formatter", group: "Code & Formatting", icon: ScanText,
    description: "Format JavaScript, JSX and TypeScript with Prettier. Code is parsed as text and never executed.",
    cardSummary: "Format JavaScript, JSX and TypeScript.",
    directoryDescription: [
      "Format JavaScript, JSX or TypeScript.",
      "Use Prettier for consistent spacing.",
      "Copy the formatted source.",
    ],
    seoTitle: "JavaScript Formatter Online – Beautify JS & TS",
    seoDescription: "Use this JS beautifier to format JavaScript, JSX or TypeScript with Prettier. Set indentation, quotes and semicolons. Your code is parsed as text.",
    keywords: "javascript beautifier js formatter prettier typescript jsx format code",
    related: ["html-formatter", "css-formatter", "code-diff-checker", "json-formatter"],
  },
  {
    id: "code-diff-checker", slug: "code-diff-checker", name: "Code Diff Checker", group: "Code & Formatting", icon: FileDiff, popular: true,
    description: "Compare two versions of code side by side or unified, ignore indentation changes and export a patch.",
    cardSummary: "Compare code and export a diff.",
    directoryDescription: [
      "Compare two versions of code.",
      "Ignore indentation-only changes.",
      "Export the differences as a patch.",
    ],
    seoTitle: "Code Diff Checker – Compare Code Side by Side",
    seoDescription: "Compare two code files side by side or in unified view with line numbers. Ignore indentation, see added and removed lines and export a unified diff patch.",
    keywords: "diff checker compare code text diff side by side unified patch git diff",
    related: ["json-compare", "text-compare", "javascript-formatter", "regex-tester"],
  },
  {
    id: "markdown-preview", slug: "markdown-preview", name: "Markdown Preview", group: "Code & Formatting", icon: FileText,
    description: "Write GitHub-flavoured Markdown with a live, sanitized preview, then export Markdown or HTML.",
    cardSummary: "Preview Markdown and export HTML.",
    directoryDescription: [
      "Write GitHub-flavored Markdown.",
      "Check the live preview as you type.",
      "Export Markdown or HTML.",
    ],
    seoTitle: "Markdown Preview – Live GFM Markdown Editor",
    seoDescription: "Write Markdown with a live preview of tables, code blocks and task lists. Export Markdown or sanitized HTML. Remote images load only when you allow them.",
    keywords: "markdown editor preview gfm readme github markdown to html",
    related: ["html-formatter", "code-diff-checker", "word-counter", "lorem-ipsum"],
  },
  // API & Frontend
  {
    id: "api-response-compare", slug: "api-response-compare", name: "API Response Compare", group: "API & Frontend", icon: ArrowLeftRight,
    description: "Compare two API JSON responses and flag potential breaking changes such as removed fields and type changes.",
    cardSummary: "Find breaking changes in API responses.",
    directoryDescription: [
      "Compare two JSON API responses.",
      "Spot removed fields and type changes.",
      "Review possible breaking changes.",
    ],
    seoTitle: "API Response Compare – Find Breaking Changes",
    seoDescription: "Compare two API JSON responses to find added, removed and changed fields and type changes. Highlights potential breaking changes with a downloadable report.",
    keywords: "api diff response comparison breaking changes json schema regression contract",
    related: ["json-compare", "json-to-typescript", "http-status-codes", "curl-builder"],
  },
  {
    id: "http-status-codes", slug: "http-status-codes", name: "HTTP Status Codes", group: "API & Frontend", icon: Network,
    description: "Searchable HTTP status code reference with meanings, common causes and practical guidance.",
    cardSummary: "Look up HTTP status code meanings.",
    directoryDescription: [
      "Look up HTTP status codes.",
      "Read what each response means.",
      "Check common causes and next steps.",
    ],
    seoTitle: "HTTP Status Codes – Meanings, Causes & Fixes",
    seoDescription: "Searchable reference of HTTP status codes from 1xx to 5xx with RFC 9110 meanings, common causes and practical guidance. Unofficial vendor codes are labelled.",
    keywords: "http status codes 404 500 403 401 502 503 response codes list rfc 9110",
    related: ["curl-builder", "api-response-compare", "url-encoder-decoder", "jwt-decoder"],
  },
  {
    id: "curl-builder", slug: "curl-builder", name: "cURL Command Builder", group: "API & Frontend", icon: Terminal,
    description: "Build cURL commands with method, headers, query parameters, JSON or form bodies and authentication.",
    cardSummary: "Build cURL commands for HTTP requests.",
    directoryDescription: [
      "Build cURL commands for requests.",
      "Set the method, headers and auth.",
      "Add a JSON or form body.",
    ],
    seoTitle: "cURL Command Builder – Generate curl Requests",
    seoDescription: "Build cURL commands with headers, query parameters, JSON or form bodies, bearer tokens and basic auth. Correct shell escaping for POSIX shells and PowerShell.",
    keywords: "curl generator curl builder http request command line api testing headers",
    related: ["http-status-codes", "url-encoder-decoder", "api-response-compare", "base64-converter"],
  },
  {
    id: "css-unit-converter", slug: "css-unit-converter", name: "CSS Unit Converter", group: "API & Frontend", icon: Ruler,
    description: "Convert between px, rem, em, vw, vh and % using your own root, parent and viewport sizes.",
    cardSummary: "Convert px, rem, em and viewport units.",
    directoryDescription: [
      "Convert px, rem, em and more.",
      "Set root, parent or viewport sizes.",
      "Work out percentages in context.",
    ],
    seoTitle: "CSS Unit Converter – px to rem, em, vw & vh",
    seoDescription: "Convert CSS units between px, rem, em, vw, vh and percent. Set the root font size, parent font size, viewport and reference dimension for accurate results.",
    keywords: "px to rem rem to px css units converter em vw vh percentage calculator",
    related: ["css-gradient-generator", "css-box-shadow-generator", "css-formatter", "percentage"],
  },
  {
    id: "css-gradient-generator", slug: "css-gradient-generator", name: "CSS Gradient Generator", group: "API & Frontend", icon: Blend,
    description: "Design linear, radial and conic CSS gradients with multiple colour stops and a live preview.",
    cardSummary: "Create linear, radial or conic gradients.",
    directoryDescription: [
      "Create a CSS gradient.",
      "Choose linear, radial or conic.",
      "Adjust color stops in the preview.",
    ],
    seoTitle: "CSS Gradient Generator – Linear, Radial, Conic",
    seoDescription: "Create linear, radial and conic CSS gradients with multiple colour stops, positions and angles. Live preview and copy-ready CSS. Free and browser-based.",
    keywords: "css gradient generator linear-gradient radial-gradient conic-gradient background colors",
    related: ["css-box-shadow-generator", "css-unit-converter", "css-formatter", "html-formatter"],
  },
  {
    id: "css-box-shadow-generator", slug: "css-box-shadow-generator", name: "CSS Box Shadow Generator", group: "API & Frontend", icon: SquareDashed,
    description: "Build layered CSS box shadows with offsets, blur, spread, colour, opacity and inset options.",
    cardSummary: "Generate layered CSS box shadows.",
    directoryDescription: [
      "Build layered CSS shadows.",
      "Tune offset, blur, spread and color.",
      "Add inset shadows when needed.",
    ],
    seoTitle: "CSS Box Shadow Generator – Layered Shadows",
    seoDescription: "Create CSS box shadows with multiple layers, offsets, blur, spread, colour, opacity and inset shadows. Live preview and copy-ready CSS.",
    keywords: "box-shadow generator css shadow layered shadows inset elevation",
    related: ["css-gradient-generator", "css-unit-converter", "css-formatter", "html-formatter"],
  },
  // Generators
  {
    id: "uuid-generator", slug: "uuid-generator", name: "UUID Generator", group: "Generators", icon: Layers, popular: true,
    description: "Generate UUID v4 and time-ordered UUID v7 values in bulk with secure randomness, and export them as TXT or CSV.",
    cardSummary: "Generate UUID v4 and v7 in bulk.",
    directoryDescription: [
      "Generate UUIDs in bulk.",
      "Choose random v4 or time-ordered v7.",
      "Export UUIDs as TXT or CSV.",
    ],
    seoTitle: "UUID Generator Online – Random UUID v4 & v7",
    seoDescription: "Generate random UUID v4 or time-ordered UUID v7 identifiers in bulk. Copy GUIDs or download them as TXT or CSV with browser-generated randomness.",
    keywords: "uuid generator guid v4 v7 bulk random unique id crypto randomUUID",
    related: ["mock-data-generator", "hash-generator", "password-generator", "timestamp-converter"],
  },
  {
    id: "mock-data-generator", slug: "mock-data-generator", name: "Mock Data Generator", group: "Generators", icon: Users,
    description: "Generate fictional test datasets with custom fields and export them as JSON, CSV or SQL INSERT statements.",
    cardSummary: "Generate mock JSON, CSV or SQL data.",
    directoryDescription: [
      "Create fictional test data.",
      "Choose the fields for your records.",
      "Export JSON, CSV or SQL.",
    ],
    seoTitle: "Mock Data Generator – JSON, CSV & SQL Data",
    seoDescription: "Generate synthetic test data with names, emails, IDs, prices and dates. Seeded and repeatable, exported as JSON, CSV or SQL INSERT. Fictional records only.",
    keywords: "mock data generator fake data test data json csv sql seed dummy records",
    related: ["uuid-generator", "json-csv-converter", "json-to-typescript", "sql-formatter"],
  },
  {
    id: "cron-builder", slug: "cron-builder", name: "Cron Expression Builder", group: "Generators", icon: CalendarClock,
    description: "Build and explain standard five-field cron expressions and preview the next run times in any timezone.",
    cardSummary: "Build cron expressions and preview runs.",
    directoryDescription: [
      "Build five-field cron schedules.",
      "Read what each expression means.",
      "Preview upcoming runs by time zone.",
    ],
    seoTitle: "Cron Expression Builder – Explain & Next Runs",
    seoDescription: "Build standard 5-field cron expressions, read them in plain English and preview the next run times in any timezone, with daylight saving changes handled.",
    keywords: "cron expression generator crontab builder schedule explain next run timezone",
    related: ["timestamp-converter", "time-converter", "uuid-generator", "http-status-codes"],
  },
  {
    id: "timestamp-converter", slug: "timestamp-converter", name: "Unix Timestamp Converter", group: "Generators", icon: Timer,
    description: "Convert Unix timestamps in seconds or milliseconds to dates, and dates to timestamps, across timezones.",
    cardSummary: "Convert Unix timestamps to dates.",
    directoryDescription: [
      "Convert Unix timestamps to dates.",
      "Use seconds or milliseconds.",
      "Convert dates back to timestamps.",
    ],
    seoTitle: "Unix Timestamp Converter – Epoch to Date",
    seoDescription: "Convert Unix timestamps in seconds, milliseconds, microseconds or nanoseconds to ISO 8601, UTC and local time, and turn dates in any time zone into timestamps.",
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
