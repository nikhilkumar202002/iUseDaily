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
  popular?: boolean;
  steps: [string, string][];
  faqs: [string, string][];
  example: string;
  limitation: string;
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
    steps: [["Paste or import JSON", "Paste a payload, import a .json file or load the sample."], ["Choose formatting", "Pick 2 spaces, 4 spaces, tabs or minified output and optionally sort object keys."], ["Review and export", "Fix any reported error, explore the tree, then copy or download the result."]],
    faqs: [
      ["Will formatting change my numbers?", "No. Numbers are kept exactly as written, so 9007199254740993 or 0.1000000000000000055 are not rounded the way JSON.parse would round them."],
      ["What happens with duplicate keys?", "The formatter keeps every member and warns you. Most JSON parsers keep only the last value, so duplicates can silently lose data in other systems."],
      ["Does it accept comments or trailing commas?", "No. The validator follows the JSON standard (RFC 8259). Comments, single quotes and trailing commas are reported as errors with their position."],
      ["Is my JSON uploaded?", "No. Parsing, formatting and the tree view run in your browser. The input is not saved or sent anywhere."],
    ],
    example: "Paste an API response with an order ID of 9007199254740993. JSON.parse would turn it into 9007199254740992, but the formatter keeps the original digits and flags that the value is beyond JavaScript's safe integer range.",
    limitation: "Input is limited to 5 MB and 256 levels of nesting. The tree view renders large arrays in pages. JSON5, comments and other JSON supersets are not accepted.",
    related: ["json-compare", "json-to-typescript", "json-yaml-converter", "json-csv-converter"],
  },
  {
    id: "json-compare", slug: "json-compare", name: "JSON Compare", group: "JSON & Data", icon: GitCompare, popular: true,
    description: "Compare two JSON documents structurally and see added, removed, changed and retyped values by path.",
    seoTitle: "JSON Compare Online – Structural JSON Diff Tool",
    seoDescription: "Compare two JSON files by structure, not text. Find added, removed and changed keys, type changes and array differences with paths. Export a difference report.",
    keywords: "json diff compare json objects structural difference json delta",
    steps: [["Add both documents", "Paste or import the original JSON on the left and the changed JSON on the right."], ["Choose array matching", "Compare arrays by position, by content regardless of order, or by an ID property."], ["Review differences", "Filter by change type, then copy or download the report."]],
    faqs: [
      ["What is the difference between a text and a structural comparison?", "A text diff reports changed lines, so reordered keys or different indentation look like changes. A structural comparison ignores formatting and key order and reports only differences in values and structure."],
      ["How are arrays compared?", "By index by default. Choose unordered matching for lists where order does not matter, or match objects by a key such as id."],
      ["Are 1.0 and 1 treated as equal?", "Yes. Numbers are compared by exact decimal value, so 1.0, 1 and 1e0 are equal, while large integers that differ in their last digit are reported."],
    ],
    example: "Compare yesterday's and today's configuration exports. With key order ignored, only real changes remain, for example $.features.beta changed from false to true and $.limits.maxUsers was added.",
    limitation: "Each document is limited to 5 MB and the report lists up to 5,000 differences. When duplicate keys exist, the last value is compared, as most JSON parsers do.",
    related: ["api-response-compare", "json-formatter", "code-diff-checker", "json-to-typescript"],
  },
  {
    id: "json-to-typescript", slug: "json-to-typescript", name: "JSON to TypeScript", group: "JSON & Data", icon: FileType,
    description: "Generate TypeScript interfaces or type aliases from JSON samples, with optional fields and union types inferred.",
    seoTitle: "JSON to TypeScript Converter – Generate Interfaces Online",
    seoDescription: "Convert JSON to TypeScript interfaces or types. Infers nested objects, arrays, optional properties and union types from your sample. Free and browser-based.",
    keywords: "json to ts json to interface typescript types generator quicktype",
    steps: [["Paste a JSON sample", "Use a real response that includes as many field variations as possible."], ["Set naming and style", "Name the root type and choose interfaces or type aliases, readonly and optional properties."], ["Copy the declarations", "Copy or download the .ts file and review the inferred types."]],
    faqs: [
      ["How are optional properties detected?", "When an array contains objects, a property missing from some of them is marked optional. A single object sample cannot show which fields are optional."],
      ["Why do I see union types?", "When the same property holds different types across samples, such as a number in one item and null in another, the generated type is a union like number | null."],
      ["Will the types match every API response?", "Not necessarily. Types are inferred from the sample you provide. Fields that never appear in the sample, or that can take other types, are not known to the generator."],
    ],
    example: "A list of two products where only one has a discount produces an interface with discount?: number. A null in another item turns that field into number | null.",
    limitation: "Empty arrays become unknown[] and large integers become number. The output describes the sample, not the full API contract, so check it against the API documentation.",
    related: ["json-formatter", "json-compare", "api-response-compare", "mock-data-generator"],
  },
  {
    id: "json-csv-converter", slug: "json-csv-converter", name: "JSON ⇄ CSV Converter", group: "JSON & Data", icon: FileSpreadsheet,
    description: "Convert JSON arrays to CSV and CSV to JSON with nested object flattening, delimiter options and type control.",
    seoTitle: "JSON to CSV & CSV to JSON Converter Online",
    seoDescription: "Convert JSON to CSV and CSV to JSON in your browser. Flatten nested objects, choose delimiters, keep leading zeros and protect exports from spreadsheet formula injection.",
    keywords: "json to csv csv to json convert flatten nested spreadsheet export",
    steps: [["Choose a direction", "Pick JSON → CSV or CSV → JSON and paste or import your data."], ["Set the options", "Choose the delimiter, header handling, flattening and type options."], ["Preview and export", "Check the preview table, then copy or download the result."]],
    faqs: [
      ["How are nested objects handled?", "They are flattened into dotted column names such as address.city. Arrays can be kept as JSON text in one cell or expanded into indexed columns."],
      ["Are leading zeros kept?", "Yes. Values stay text unless you turn on number detection, and numbers with leading zeros such as 00123 always stay text."],
      ["What is formula injection protection?", "Cells starting with =, +, -, @ or a tab can run as formulas when a CSV is opened in a spreadsheet. The converter prefixes them with an apostrophe in CSV exports."],
    ],
    example: "Export a list of users with a nested address object. The CSV gets name, email, address.city and address.zip columns, and a ZIP code of 01234 stays 01234.",
    limitation: "Inputs are limited to 5 MB and 10,000 rows. Converting CSV back to JSON cannot recreate types that CSV does not store, so check numbers, booleans and empty values.",
    related: ["json-formatter", "json-yaml-converter", "excel-csv-cleaner", "mock-data-generator"],
  },
  {
    id: "json-yaml-converter", slug: "json-yaml-converter", name: "JSON ⇄ YAML Converter", group: "JSON & Data", icon: FileBraces,
    description: "Convert JSON to YAML and YAML to JSON with safe parsing, validation and indentation control.",
    seoTitle: "JSON to YAML & YAML to JSON Converter Online",
    seoDescription: "Convert JSON to YAML and YAML to JSON safely in your browser. Validates syntax, limits aliases, rejects custom tags and reports values JSON cannot represent.",
    keywords: "yaml to json json to yaml converter validate kubernetes docker compose config",
    steps: [["Choose a direction", "Select JSON → YAML or YAML → JSON and paste or import a file."], ["Set indentation", "Choose 2 or 4 spaces for the output."], ["Review and export", "Fix any reported errors or warnings, then copy or download."]],
    faqs: [
      ["Is YAML parsing safe?", "Yes. Only standard YAML 1.2 core types are allowed. Custom tags are rejected, nothing is executed and alias expansion is limited to prevent “billion laughs” style inputs."],
      ["Which YAML values cannot become JSON?", "Values such as .inf, .nan, binary data and non-string map keys have no exact JSON equivalent. The converter reports them instead of silently changing them."],
      ["Can it convert files with multiple documents?", "Yes. A YAML stream with several documents separated by --- becomes a JSON array with one item per document."],
    ],
    example: "Paste a docker-compose.yml to get JSON for a script that needs it. Comments are not part of the data model, so they do not appear in the JSON output.",
    limitation: "YAML comments and anchors are not preserved when converting to JSON. Inputs are limited to 2 MB, 100 alias references and 256 levels of nesting.",
    related: ["json-formatter", "json-csv-converter", "xml-formatter", "json-compare"],
  },
  {
    id: "xml-formatter", slug: "xml-formatter", name: "XML Formatter & Validator", group: "JSON & Data", icon: FileCode,
    description: "Format, minify and check XML well-formedness without expanding entities or loading external resources.",
    seoTitle: "XML Formatter & Validator Online – Pretty Print and Minify XML",
    seoDescription: "Format and minify XML, and check that it is well formed, with line and column errors. External entities are never resolved and mixed content is kept as written.",
    keywords: "xml beautifier pretty print xml validator well-formed minify xml viewer",
    steps: [["Paste or import XML", "Paste a document or import an .xml, .svg, .xsd or similar file."], ["Format or minify", "Choose the indentation, then format or minify."], ["Fix and export", "Correct any reported errors, then copy or download the output."]],
    faqs: [
      ["Does it validate against a schema?", "No. It checks that the document is well formed, for example that tags match and attributes are quoted. It does not validate against a DTD or an XML Schema."],
      ["Is it safe for untrusted XML?", "Yes. The formatter never resolves external entities or loads DOCTYPE resources. Entity references are kept exactly as written."],
      ["Will formatting change my text?", "Elements that contain text mixed with child elements, and elements marked xml:space=\"preserve\", are kept exactly as written so meaningful whitespace is not changed."],
    ],
    example: "A single-line SOAP response becomes an indented tree. A <description> that mixes text and <em> tags stays on one line, so its spacing is unchanged.",
    limitation: "Whitespace-only text between elements is replaced by indentation. Attributes are rewritten with double quotes. Inputs are limited to 5 MB.",
    related: ["html-formatter", "json-yaml-converter", "json-formatter", "code-diff-checker"],
  },
  // Encoding & Security
  {
    id: "base64-converter", slug: "base64-converter", name: "Base64 Encoder & Decoder", group: "Encoding & Security", icon: Binary, popular: true,
    description: "Encode and decode Base64 and Base64URL text with UTF-8 support, and convert files to and from Base64.",
    seoTitle: "Base64 Encode & Decode Online – Base64URL and UTF-8",
    seoDescription: "Encode text to Base64 or Base64URL and decode it back with full UTF-8 support. Convert files to Base64 and download decoded data. Invalid input is reported.",
    keywords: "base64 encode decode base64url atob btoa utf-8 file to base64",
    steps: [["Choose encode or decode", "Pick the direction and the Base64 or Base64URL alphabet."], ["Enter text or choose a file", "Type text, paste Base64 or select a file to encode."], ["Copy or download", "Copy the result or download decoded bytes as a file."]],
    faqs: [
      ["Is Base64 encryption?", "No. Base64 is a reversible encoding that anyone can decode. Do not use it to protect passwords or secrets."],
      ["What is Base64URL?", "A variant that uses - and _ instead of + and /, usually without = padding, so values are safe in URLs and file names. JWTs use Base64URL."],
      ["Why does decoded text look garbled?", "The data may not be UTF-8 text, for example an image or compressed file. The tool says when bytes are not valid UTF-8 so you can download them as a file instead."],
    ],
    example: "Encoding “héllo ✓” gives aMOpbGxvIOKckw== in standard Base64 and aMOpbGxvIOKckw in Base64URL. Decoding either returns the original text.",
    limitation: "Text and files are limited to 10 MB. Decoded data is never opened or run; binary results are offered as a download.",
    related: ["jwt-decoder", "url-encoder-decoder", "hash-generator", "image-base64"],
  },
  {
    id: "jwt-decoder", slug: "jwt-decoder", name: "JWT Decoder", group: "Encoding & Security", icon: KeySquare, popular: true,
    description: "Decode JSON Web Token headers and claims, with readable timestamps and expiry status. Decoding only — no verification.",
    seoTitle: "JWT Decoder Online – Decode JSON Web Token Claims",
    seoDescription: "Decode a JWT header and payload, read iss, sub, aud, iat, nbf and exp as dates and see whether it has expired. Tokens stay in your browser and are never stored.",
    keywords: "jwt decode json web token parser claims exp iat bearer token inspect",
    steps: [["Paste a token", "Paste a JWT. A leading “Bearer ” prefix is removed automatically."], ["Review the claims", "Read the header, payload, algorithm and standard claims with readable dates."], ["Check the time window", "See whether the token is expired or not yet valid on this device's clock."]],
    faqs: [
      ["Does decoding prove a token is valid?", "No. Anyone can create a token with any claims. Only verifying the signature with the correct key, on your server, proves a token is authentic."],
      ["Is it safe to paste a production token?", "The token is decoded in your browser and is not sent, logged or stored. A live token still grants access, so prefer test tokens and clear the field when you are done."],
      ["Why is the expiry shown as relative time?", "The exp, iat and nbf claims are seconds since 1970. The decoder converts them to UTC and local time and compares them with your device's clock."],
    ],
    example: "A token with exp 1765003600 shows Expires 2025-12-06T06:46:40Z. If your clock is past that time, the status shows Expired. That reflects the time window only, not authenticity.",
    limitation: "Signatures are not verified and encrypted JWE tokens cannot be read. Expiry status depends on your device clock.",
    related: ["base64-converter", "hmac-generator", "timestamp-converter", "json-formatter"],
  },
  {
    id: "url-encoder-decoder", slug: "url-encoder-decoder", name: "URL Encoder & Decoder", group: "Encoding & Security", icon: Link2,
    description: "Percent-encode and decode URLs and components, and parse or build query strings with repeated parameters.",
    seoTitle: "URL Encoder & Decoder Online – Encode Query Strings",
    seoDescription: "Encode and decode URL components and full URLs, parse query strings into parameters and build new ones. Handles Unicode and repeated keys correctly.",
    keywords: "url encode decode percent encoding encodeURIComponent query string parser",
    steps: [["Choose a mode", "Encode or decode text, or switch to the query parameter editor."], ["Pick the encoding rules", "Use component encoding for a single value, or full URL encoding to keep URL syntax."], ["Copy the result", "Copy the encoded text or the rebuilt URL."]],
    faqs: [
      ["What is the difference between encodeURI and encodeURIComponent?", "encodeURIComponent escapes every reserved character, including / ? & = and #, so use it for a single query value or path segment. encodeURI keeps those characters so a complete URL stays usable."],
      ["Should + mean a space?", "Only in form-encoded query strings (application/x-www-form-urlencoded). Turn on “+ as space” when decoding those. Elsewhere, + is a literal plus sign."],
      ["What about repeated parameters like tag=a&tag=b?", "They are kept as separate rows in their original order. None are merged or dropped."],
    ],
    example: "Encoding the search value “café & bar” as a component gives caf%C3%A9%20%26%20bar. Full URL encoding would leave the & unescaped, so it would break the query string.",
    limitation: "The decoder reports malformed percent escapes instead of guessing. Internationalised domain names are not converted to Punycode.",
    related: ["base64-converter", "curl-builder", "jwt-decoder", "http-status-codes"],
  },
  {
    id: "hash-generator", slug: "hash-generator", name: "Hash Generator", group: "Encoding & Security", icon: Hash,
    description: "Generate SHA-256, SHA-384, SHA-512 and legacy SHA-1 hashes of text or files, and compare checksums.",
    seoTitle: "SHA-256 Hash Generator & Checksum Checker Online",
    seoDescription: "Calculate SHA-256, SHA-384, SHA-512 and SHA-1 hashes of text or files in your browser with Web Crypto. Output hex or Base64 and verify a download checksum.",
    keywords: "sha256 sha512 sha1 hash checksum verify file hash generator web crypto",
    steps: [["Enter text or choose a file", "Text is hashed as UTF-8. Files are read locally and never uploaded."], ["Pick the algorithm and format", "Choose SHA-256 or another algorithm, with hex or Base64 output."], ["Compare a checksum", "Paste an expected checksum to check that the file matches."]],
    faqs: [
      ["Can I use this to store passwords?", "No. Plain SHA hashes are fast, which makes guessing passwords easy. Store passwords with a dedicated password-hashing function such as Argon2, scrypt or bcrypt on your server."],
      ["Why is SHA-1 marked as legacy?", "Practical SHA-1 collisions have been demonstrated, so it is unsuitable for signatures or other collision-resistant uses. It is offered only to check older checksums."],
      ["Is MD5 supported?", "No. MD5 is broken for security use and browsers' Web Crypto API does not provide it. Use SHA-256 checksums where possible."],
    ],
    example: "The SHA-256 hash of “abc” is ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad. Paste a vendor's published checksum to confirm a downloaded installer matches.",
    limitation: "Files are read fully into memory, up to 200 MB. Text is always hashed as UTF-8, so line endings and trailing spaces change the result.",
    related: ["hmac-generator", "base64-converter", "uuid-generator", "password-generator"],
  },
  {
    id: "hmac-generator", slug: "hmac-generator", name: "HMAC Generator", group: "Encoding & Security", icon: FingerprintPattern,
    description: "Create HMAC-SHA256, SHA-384 and SHA-512 signatures for webhook and API testing. Keys are never stored.",
    seoTitle: "HMAC Generator Online – HMAC-SHA256 Signature Tool",
    seoDescription: "Generate HMAC-SHA256, HMAC-SHA384 and HMAC-SHA512 signatures with Web Crypto to test webhooks and APIs. Hex and Base64 output. Secret keys stay in your browser.",
    keywords: "hmac sha256 signature webhook verify generate hmac online api signing",
    steps: [["Enter the message", "Paste the exact message or payload. Every byte affects the signature."], ["Enter the secret key", "Type the key as text, hex or Base64. It is hidden by default."], ["Compare signatures", "Copy the hex or Base64 signature and compare it with the expected value."]],
    faqs: [
      ["Why does my signature not match the webhook header?", "Most mismatches come from the payload: providers sign the exact raw body, so reformatting JSON, changing line endings or adding a trailing newline changes the result. Some providers also sign a timestamp with the body."],
      ["Is my secret key saved?", "No. The key exists only in this page's memory and is not stored, logged or sent anywhere."],
      ["Which key format should I choose?", "Use the format your provider documents. Many webhook secrets are plain text, while some APIs give hex or Base64 keys that must be decoded first."],
    ],
    example: "With key “Jefe” and message “what do ya want for nothing?”, HMAC-SHA256 is 5bdcc146bf60754e6a042426089575c75a003f089d2739839dec58b964ec3843 (RFC 4231 test case 2).",
    limitation: "Test with non-production keys where possible. The message is signed as UTF-8 text, so binary payloads cannot be signed here.",
    related: ["hash-generator", "jwt-decoder", "base64-converter", "curl-builder"],
  },
  // Code & Formatting
  {
    id: "regex-tester", slug: "regex-tester", name: "Regex Tester", group: "Code & Formatting", icon: Regex, popular: true,
    description: "Test JavaScript regular expressions with live match highlighting, capture groups and replace preview.",
    seoTitle: "Regex Tester Online – JavaScript Regular Expression Tester",
    seoDescription: "Test JavaScript regular expressions with match highlighting, numbered and named capture groups, flags and a replace preview. Runs safely in a time-limited worker.",
    keywords: "regex tester regexp javascript regular expression match capture groups replace",
    steps: [["Enter a pattern and flags", "Type the expression without slashes and toggle flags such as g, i and m."], ["Add test text", "Matches are highlighted and listed with their capture groups."], ["Preview replacement", "Enter a replacement using $1 or $<name> to see the result."]],
    faqs: [
      ["Which regex engine is used?", "Your browser's JavaScript (ECMAScript) engine. Syntax and behaviour can differ from PCRE, Python or .NET, for example in lookbehind and Unicode property support."],
      ["What happens if a pattern hangs?", "Matching runs in a separate worker that is stopped after 1.5 seconds, so catastrophic backtracking cannot freeze the page."],
      ["How do I reference groups in the replacement?", "Use $1, $2 for numbered groups, $<name> for named groups and $& for the whole match."],
    ],
    example: "The pattern (?<year>\\d{4})-(?<month>\\d{2}) with flag g finds 2026-12 and 2027-01. Replacing with $<month>/$<year> gives 12/2026 and 01/2027.",
    limitation: "Test text is limited to 1 MB and 5,000 listed matches. Behaviour reflects the JavaScript engine in your current browser.",
    related: ["code-diff-checker", "json-formatter", "url-encoder-decoder", "remove-duplicates"],
  },
  {
    id: "sql-formatter", slug: "sql-formatter", name: "SQL Formatter", group: "Code & Formatting", icon: Database,
    description: "Format SQL for standard SQL, MySQL, PostgreSQL, SQLite and SQL Server with keyword case and indentation options.",
    seoTitle: "SQL Formatter Online – Beautify MySQL, PostgreSQL & SQL Server",
    seoDescription: "Format and beautify SQL queries for MySQL, PostgreSQL, SQLite, SQL Server and standard SQL. Set keyword case and indentation. Queries are never run.",
    keywords: "sql beautifier format sql query pretty print mysql postgres tsql sqlite",
    steps: [["Paste your SQL", "Paste a query or import a .sql file."], ["Choose the dialect", "Pick the database dialect, keyword case and indentation."], ["Copy or download", "Copy the formatted SQL or save it as a file."]],
    faqs: [
      ["Does formatting check my query?", "No. The formatter changes layout only and does not validate tables, columns or full syntax. A query can format cleanly and still fail on your database."],
      ["Are my queries executed?", "No. Nothing is run and no database connection or credentials are needed."],
      ["Why choose a dialect?", "Dialects differ in identifiers, operators and keywords, for example backtick quoting in MySQL or :: casts in PostgreSQL. The right dialect keeps those intact."],
    ],
    example: "A one-line SELECT with two JOINs and a WHERE clause becomes one clause per line, with uppercase keywords and indented join conditions, ready for code review.",
    limitation: "Formatting depends on the open-source sql-formatter library and can fail on vendor extensions it does not recognise. Comments are kept, but their position can shift.",
    related: ["code-diff-checker", "mock-data-generator", "javascript-formatter", "json-formatter"],
  },
  {
    id: "html-formatter", slug: "html-formatter", name: "HTML Formatter", group: "Code & Formatting", icon: CodeXml,
    description: "Beautify HTML with Prettier, including embedded CSS and JavaScript, without rendering or running the code.",
    seoTitle: "HTML Formatter Online – Beautify HTML with Prettier",
    seoDescription: "Format HTML online using Prettier with whitespace-sensitive rules. Embedded style and script blocks are formatted too. Your markup is never rendered or executed.",
    keywords: "html beautifier format html prettier pretty print markup indent",
    steps: [["Paste HTML", "Paste markup or import an .html file."], ["Set indentation and width", "Choose spaces or tabs and the print width."], ["Format and export", "Copy the result or download it as a file."]],
    faqs: [
      ["Will formatting change how my page looks?", "Prettier follows CSS display rules for whitespace, so inline elements keep meaningful spacing. Check pages that depend on exact whitespace in inline content."],
      ["Is my HTML rendered?", "No. The markup is treated as text in a background worker and is never inserted into this page."],
      ["Can it minify HTML?", "No. Safe HTML minification depends on how each element is displayed, so this tool formats only."],
    ],
    example: "Paste a minified landing page template. Each block element moves to its own line, attributes wrap at the print width, and an inline <style> block is indented as CSS.",
    limitation: "Invalid markup that Prettier cannot parse is reported rather than repaired. Template syntax such as Handlebars or Jinja may not be supported.",
    related: ["css-formatter", "javascript-formatter", "markdown-preview", "xml-formatter"],
  },
  {
    id: "css-formatter", slug: "css-formatter", name: "CSS Formatter & Minifier", group: "Code & Formatting", icon: Palette,
    description: "Beautify CSS with Prettier or minify it safely by removing comments and collapsible whitespace.",
    seoTitle: "CSS Formatter & Minifier Online – Beautify or Minify CSS",
    seoDescription: "Format CSS with Prettier or minify it by removing comments and extra whitespace. Strings and significant spaces are kept. Runs in a browser worker.",
    keywords: "css beautifier css minifier format css prettify compress stylesheet",
    steps: [["Paste CSS", "Paste a stylesheet or import a .css file."], ["Format or minify", "Choose Prettier formatting or minification and the indentation."], ["Copy or download", "Copy the output or save it."]],
    faqs: [
      ["How does the minifier work?", "It removes comments and whitespace that CSS never needs, such as spaces around braces and semicolons. It does not rename, merge or reorder rules."],
      ["Does it support SCSS or Less?", "The formatter uses the CSS parser. Simple SCSS can work, but SCSS- and Less-specific syntax is not guaranteed."],
      ["Why is my file only slightly smaller?", "Whitespace removal is a safe, small saving. Most sites get more from server compression, such as gzip or Brotli, and from removing unused rules."],
    ],
    example: "A 1,200-line stylesheet with comments minifies to one line. Selectors such as a :hover keep their meaningful space, and strings like content: \"a  b\" are unchanged.",
    limitation: "Minification is conservative and does not shorten colours or values. Inputs are limited to 2 MB.",
    related: ["html-formatter", "css-gradient-generator", "css-box-shadow-generator", "css-unit-converter"],
  },
  {
    id: "javascript-formatter", slug: "javascript-formatter", name: "JavaScript Formatter", group: "Code & Formatting", icon: ScanText,
    description: "Format JavaScript, JSX and TypeScript with Prettier. Code is parsed as text and never executed.",
    seoTitle: "JavaScript Formatter Online – Beautify JS & TypeScript with Prettier",
    seoDescription: "Beautify JavaScript, JSX and TypeScript using Prettier in your browser. Choose indentation, semicolons and quotes. Your code is parsed, never run.",
    keywords: "javascript beautifier js formatter prettier typescript jsx format code",
    steps: [["Paste code", "Paste JavaScript or TypeScript, or import a file."], ["Pick the language and style", "Choose JS/JSX or TypeScript, indentation, semicolons and quotes."], ["Format and export", "Fix any syntax error shown, then copy or download."]],
    faqs: [
      ["Is my code executed?", "No. Prettier parses the code into a syntax tree in a background worker and prints it again. Nothing is evaluated."],
      ["Can it minify JavaScript?", "No. Safe minification needs a full optimiser such as Terser or esbuild, so this tool formats only."],
      ["Does formatting change behaviour?", "Prettier changes layout, not meaning. With semicolons turned off it adds them where automatic semicolon insertion would otherwise change behaviour."],
    ],
    example: "A compressed one-line function becomes readable, consistently indented code, and a syntax error such as a missing bracket is reported with its line and column.",
    limitation: "Flow and experimental syntax may not parse. Inputs are limited to 2 MB and formatting stops after 15 seconds.",
    related: ["html-formatter", "css-formatter", "code-diff-checker", "json-formatter"],
  },
  {
    id: "code-diff-checker", slug: "code-diff-checker", name: "Code Diff Checker", group: "Code & Formatting", icon: FileDiff, popular: true,
    description: "Compare two versions of code side by side or unified, ignore whitespace and export a patch.",
    seoTitle: "Code Diff Checker Online – Compare Code Side by Side",
    seoDescription: "Compare two code files side by side or in unified view with line numbers. Ignore whitespace, see added and removed lines and export a unified diff patch.",
    keywords: "diff checker compare code text diff side by side unified patch git diff",
    steps: [["Add both versions", "Paste or import the original and changed code."], ["Choose the view", "Switch between side-by-side and unified, and optionally ignore whitespace."], ["Export the patch", "Copy or download a unified diff for review or for git apply."]],
    faqs: [
      ["What does ignore whitespace do?", "It treats lines that differ only in spaces, tabs or line endings as equal, which helps after re-indentation."],
      ["Can I apply the exported patch?", "The patch uses the unified diff format. Name the files to match your repository paths before using git apply or patch."],
      ["How large can the files be?", "Up to 1 MB and 20,000 lines per side. Very different inputs are stopped after a time limit rather than freezing the page."],
    ],
    example: "Paste two versions of a config loader. The side-by-side view shows a changed default timeout on line 12 and a new retry block added after line 30, and the patch exports both hunks.",
    limitation: "The comparison works line by line and does not detect moved blocks. Very large or very different inputs may be stopped by the time limit.",
    related: ["json-compare", "text-compare", "javascript-formatter", "regex-tester"],
  },
  {
    id: "markdown-preview", slug: "markdown-preview", name: "Markdown Preview", group: "Code & Formatting", icon: FileText,
    description: "Write GitHub-flavoured Markdown with a live, sanitized preview, then export Markdown or HTML.",
    seoTitle: "Markdown Preview Online – Live GitHub-Flavoured Markdown Editor",
    seoDescription: "Write Markdown with a live preview of tables, code blocks, task lists and headings. Export Markdown or sanitized HTML. External images load only when you allow them.",
    keywords: "markdown editor preview gfm readme github markdown to html",
    steps: [["Write or import Markdown", "Type in the editor or import a .md file such as a README."], ["Check the preview", "The preview updates as you type, with scripts and unsafe HTML removed."], ["Export", "Copy or download the Markdown or the sanitized HTML."]],
    faqs: [
      ["Is raw HTML allowed?", "Safe HTML is kept, but scripts, event handlers, iframes and other active content are removed before the preview is shown or exported."],
      ["Why are images not showing?", "Remote images are blocked by default because loading them can reveal your IP address to the image host. Choose Load remote images if you trust the sources."],
      ["Does it match GitHub exactly?", "It supports GitHub-flavoured Markdown tables, task lists and fenced code. GitHub-specific features such as mentions, emoji shortcodes and diagrams are not rendered."],
    ],
    example: "Draft a README with a feature table, an install code block and a task list. The preview shows the table and checkboxes, and the exported HTML is sanitized.",
    limitation: "Syntax highlighting inside the preview is not applied. Rendering may differ slightly from GitHub's renderer.",
    related: ["html-formatter", "code-diff-checker", "word-counter", "lorem-ipsum"],
  },
  // API & Frontend
  {
    id: "api-response-compare", slug: "api-response-compare", name: "API Response Compare", group: "API & Frontend", icon: ArrowLeftRight,
    description: "Compare two API JSON responses and flag potential breaking changes such as removed fields and type changes.",
    seoTitle: "API Response Compare – Detect Breaking Changes in JSON",
    seoDescription: "Compare two API JSON responses to find added, removed and changed fields and type changes. Highlights potential breaking changes with a downloadable report.",
    keywords: "api diff response comparison breaking changes json schema regression contract",
    steps: [["Paste both responses", "Paste or import the old and new API responses."], ["Choose array matching", "Match list items by position, by content or by an ID field."], ["Review the risks", "Check the breaking and potential changes first, then export the report."]],
    faqs: [
      ["How are breaking changes identified?", "Removed fields and type changes are marked breaking, and fields that become null are marked potential. These are heuristics based on two samples, not a guarantee of compatibility."],
      ["Does it call my API?", "No. Paste or import responses you already have. No requests are sent."],
      ["Can it compare an OpenAPI schema?", "No. It compares example responses. A schema comparison tool is better suited to checking a full API contract."],
    ],
    example: "Compare v1 and v2 responses from a user endpoint. Removing $.user.phone and changing $.user.id from a number to a string are flagged as breaking, while a new $.user.avatarUrl is marked safe.",
    limitation: "Two samples cannot show every possible response. Optional fields that are absent in one sample appear as removed or added.",
    related: ["json-compare", "json-to-typescript", "http-status-codes", "curl-builder"],
  },
  {
    id: "http-status-codes", slug: "http-status-codes", name: "HTTP Status Codes", group: "API & Frontend", icon: Network,
    description: "Searchable HTTP status code reference with meanings, common causes and practical guidance.",
    seoTitle: "HTTP Status Codes List – Meanings, Causes & Fixes",
    seoDescription: "Searchable reference of HTTP status codes from 1xx to 5xx with RFC 9110 meanings, common causes and practical guidance. Unofficial vendor codes are labelled.",
    keywords: "http status codes 404 500 403 401 502 503 response codes list rfc 9110",
    steps: [["Search or filter", "Type a code or a word such as “redirect”, or filter by class."], ["Read the guidance", "Each code shows its standard meaning, common causes and what to check."], ["Check the source", "Standard codes list their specification. Unofficial codes are clearly labelled."]],
    faqs: [
      ["What is the difference between 401 and 403?", "401 means the request lacks valid authentication, so the client should authenticate. 403 means the server understood who you are but refuses the request."],
      ["When should I use 301, 302, 307 or 308?", "301 and 308 are permanent, 302 and 307 temporary. 307 and 308 require clients to keep the request method and body. 301 and 302 allow a POST to become a GET."],
      ["Are codes like 499 or 520 standard?", "No. 499 is used by nginx and 520–527 by Cloudflare. They are labelled unofficial in this reference."],
    ],
    example: "Search “gateway” to compare 502 Bad Gateway, an invalid response from an upstream server, with 504 Gateway Timeout, where the upstream did not respond in time.",
    limitation: "The reference summarises the specifications for everyday use. Check the cited RFC for edge cases and for headers that each status requires.",
    related: ["curl-builder", "api-response-compare", "url-encoder-decoder", "jwt-decoder"],
  },
  {
    id: "curl-builder", slug: "curl-builder", name: "cURL Command Builder", group: "API & Frontend", icon: Terminal,
    description: "Build cURL commands with method, headers, query parameters, JSON or form bodies and authentication.",
    seoTitle: "cURL Command Builder Online – Generate curl Requests",
    seoDescription: "Build cURL commands with headers, query parameters, JSON or form bodies, bearer tokens and basic auth. Correct shell escaping for POSIX shells and PowerShell.",
    keywords: "curl generator curl builder http request command line api testing headers",
    steps: [["Set the request", "Choose the method and URL and add query parameters and headers."], ["Add a body and auth", "Add a JSON, form or raw body and optional bearer or basic authentication."], ["Copy the command", "Choose your shell and copy the command to run in your terminal."]],
    faqs: [
      ["Which shells are supported?", "POSIX shells such as bash, zsh and sh, which use single-quote escaping, and Windows PowerShell, which calls curl.exe with PowerShell quoting. Windows cmd.exe is not supported."],
      ["Does the builder send the request?", "No. It only generates the command. Nothing is sent from this page."],
      ["Are my tokens saved?", "No. Credentials exist only in this page's memory. Remember that commands saved in your shell history can expose tokens."],
    ],
    example: "A POST to https://api.example.com/v1/orders with a bearer token and a JSON body produces a curl command with -X POST, -H headers and a single-quoted --data-raw body.",
    limitation: "File uploads and multipart attachments are not supported. Review the command before running it, especially in shared terminals.",
    related: ["http-status-codes", "url-encoder-decoder", "api-response-compare", "base64-converter"],
  },
  {
    id: "css-unit-converter", slug: "css-unit-converter", name: "CSS Unit Converter", group: "API & Frontend", icon: Ruler,
    description: "Convert between px, rem, em, vw, vh and % using your own root, parent and viewport sizes.",
    seoTitle: "CSS Unit Converter – px to rem, em, vw, vh & Percent",
    seoDescription: "Convert CSS units between px, rem, em, vw, vh and percent. Set the root font size, parent font size, viewport and reference dimension for accurate results.",
    keywords: "px to rem rem to px css units converter em vw vh percentage calculator",
    steps: [["Enter a value and unit", "Type a value such as 24 and choose its unit."], ["Set the context", "Enter the root font size, parent font size, viewport size and reference dimension."], ["Copy a result", "Copy the converted value in any unit."]],
    faqs: [
      ["Why do relative units need context?", "rem depends on the root font size, em on the element's font size, vw and vh on the viewport, and % on a reference length. The same value means different pixel sizes in different contexts."],
      ["What root font size should I use?", "Browsers default to 16px, but users can change it. Use rem for text so it respects their setting."],
      ["What does % refer to?", "It depends on the property. For width it is the containing block's width, and for font-size it is the parent's font size. Enter the reference that applies to your property."],
    ],
    example: "With a 16px root, 24px is 1.5rem. Inside a 20px parent the same 24px is 1.2em, and on a 1440px-wide viewport it is about 1.6667vw.",
    limitation: "Results are mathematical conversions for the context you enter. They do not account for zoom, min/max constraints or other CSS rules.",
    related: ["css-gradient-generator", "css-box-shadow-generator", "css-formatter", "percentage-calculator"],
  },
  {
    id: "css-gradient-generator", slug: "css-gradient-generator", name: "CSS Gradient Generator", group: "API & Frontend", icon: Blend,
    description: "Design linear, radial and conic CSS gradients with multiple colour stops and a live preview.",
    seoTitle: "CSS Gradient Generator – Linear, Radial & Conic Gradients",
    seoDescription: "Create linear, radial and conic CSS gradients with multiple colour stops, positions and angles. Live preview and copy-ready CSS. Free and browser-based.",
    keywords: "css gradient generator linear-gradient radial-gradient conic-gradient background colors",
    steps: [["Choose a gradient type", "Pick linear, radial or conic and set the angle or shape."], ["Edit colour stops", "Add, remove and position colour stops, including transparency."], ["Copy the CSS", "Copy the background declaration into your stylesheet."]],
    faqs: [
      ["Which browsers support these gradients?", "Linear, radial and conic gradients are supported in all current major browsers. Conic gradients need Safari 12.1 or later."],
      ["How do I make a hard colour edge?", "Place two stops at the same position. For example, red 50% followed by blue 50% creates a sharp line."],
      ["Is text on a gradient accessible?", "Check contrast at the lightest and darkest parts behind the text. A gradient can pass contrast in one area and fail in another."],
    ],
    example: "A 135° linear gradient from #6366F1 at 0% to #2563EB at 100% gives a blue-violet hero background: background: linear-gradient(135deg, #6366f1 0%, #2563eb 100%).",
    limitation: "Colours are output as hex or rgba. Advanced syntax such as colour hints, interpolation colour spaces and repeating gradients is not edited here.",
    related: ["css-box-shadow-generator", "css-unit-converter", "css-formatter", "html-formatter"],
  },
  {
    id: "css-box-shadow-generator", slug: "css-box-shadow-generator", name: "CSS Box Shadow Generator", group: "API & Frontend", icon: SquareDashed,
    description: "Build layered CSS box shadows with offsets, blur, spread, colour, opacity and inset options.",
    seoTitle: "CSS Box Shadow Generator – Layered and Inset Shadows",
    seoDescription: "Create CSS box shadows with multiple layers, offsets, blur, spread, colour, opacity and inset shadows. Live preview and copy-ready CSS.",
    keywords: "box-shadow generator css shadow layered shadows inset elevation",
    steps: [["Adjust a layer", "Set the horizontal and vertical offset, blur, spread, colour and opacity."], ["Add layers", "Stack several shadows for softer, more realistic depth, or make a layer inset."], ["Copy the CSS", "Copy the box-shadow declaration."]],
    faqs: [
      ["Why use several shadow layers?", "Combining a tight, darker shadow with a wide, faint one looks more natural than a single large blur."],
      ["What does spread do?", "Positive spread enlarges the shadow before blurring and negative spread shrinks it. Negative spread is useful for shadows that appear only below an element."],
      ["Do shadows affect performance?", "Large blurs on many elements, or shadows that animate, can be expensive to paint. Animate opacity or transform instead where possible."],
    ],
    example: "Two layers, 0 1px 2px rgba(15,23,42,0.08) and 0 8px 24px rgba(15,23,42,0.12), give a subtle card elevation that suits both light backgrounds and modals.",
    limitation: "The preview shows the shadow on a sample box. Check the result on your real background, especially in dark mode.",
    related: ["css-gradient-generator", "css-unit-converter", "css-formatter", "html-formatter"],
  },
  // Generators
  {
    id: "uuid-generator", slug: "uuid-generator", name: "UUID Generator", group: "Generators", icon: Layers, popular: true,
    description: "Generate UUID v4 and time-ordered UUID v7 values in bulk with secure randomness, and export them as TXT or CSV.",
    seoTitle: "UUID Generator Online – Bulk UUID v4 and v7",
    seoDescription: "Generate random UUID v4 or time-ordered UUID v7 values in bulk using the browser's cryptographically secure random generator. Copy or export TXT and CSV.",
    keywords: "uuid generator guid v4 v7 bulk random unique id crypto randomUUID",
    steps: [["Choose the version", "Pick v4 for random IDs or v7 for IDs that sort by creation time."], ["Set the quantity and format", "Generate 1 to 10,000 IDs in lowercase or uppercase."], ["Copy or export", "Copy one or all IDs, or download them as TXT or CSV."]],
    faqs: [
      ["Can two UUIDs ever be the same?", "A collision is extremely unlikely with 122 random bits in v4, but it is not impossible. Keep unique constraints in your database."],
      ["When should I use UUID v7?", "v7 starts with a millisecond timestamp, so values sort roughly by creation time. That improves index locality in databases. Use v4 when IDs must not reveal creation time."],
      ["Where does the randomness come from?", "From crypto.randomUUID and crypto.getRandomValues, the browser's cryptographically secure generator. Math.random is never used."],
    ],
    example: "Generate 500 v7 IDs for seeding test records. They sort in the order they were created, and the embedded timestamp can be read back from the first 48 bits.",
    limitation: "Up to 10,000 IDs per batch. A UUID v7 reveals approximately when it was created.",
    related: ["mock-data-generator", "hash-generator", "password-generator", "timestamp-converter"],
  },
  {
    id: "mock-data-generator", slug: "mock-data-generator", name: "Mock Data Generator", group: "Generators", icon: Users,
    description: "Generate fictional test datasets with custom fields and export them as JSON, CSV or SQL INSERT statements.",
    seoTitle: "Mock Data Generator – Fake JSON, CSV & SQL Test Data",
    seoDescription: "Generate synthetic test data with names, emails, IDs, prices, dates and more. Seeded and repeatable, exported as JSON, CSV or SQL INSERT statements. Fictional records only.",
    keywords: "mock data generator fake data test data json csv sql seed dummy records",
    steps: [["Define the fields", "Add fields, name them and choose a type for each."], ["Set count and seed", "Choose how many records to create. Reuse a seed to get the same data again."], ["Export", "Preview the rows, then copy or download JSON, CSV or SQL."]],
    faqs: [
      ["Is the data real?", "No. Names come from a small built-in list of fictional combinations, and emails use reserved example domains such as example.com that cannot receive mail."],
      ["What does the seed do?", "The same seed and field setup always produce the same records, which keeps tests and screenshots reproducible."],
      ["Is the SQL safe to run?", "Values are escaped for standard SQL string literals and identifiers are quoted. Review the statements and use a test database."],
    ],
    example: "Create 100 customer rows with Sequential ID, Name, Email, Signup date and Plan price, using seed 42, and export SQL INSERT statements for a local test database.",
    limitation: "Up to 10,000 records. The data has simple distributions and is not a substitute for realistic production-like datasets or privacy-reviewed samples.",
    related: ["uuid-generator", "json-csv-converter", "json-to-typescript", "sql-formatter"],
  },
  {
    id: "cron-builder", slug: "cron-builder", name: "Cron Expression Builder", group: "Generators", icon: CalendarClock,
    description: "Build and explain standard five-field cron expressions and preview the next run times in any timezone.",
    seoTitle: "Cron Expression Builder & Explainer – Next Run Times",
    seoDescription: "Build standard 5-field cron expressions, read them in plain English and preview the next run times in any timezone, with daylight saving changes handled.",
    keywords: "cron expression generator crontab builder schedule explain next run timezone",
    steps: [["Start from a preset or type", "Choose a common schedule or edit the five fields."], ["Read the explanation", "Check the plain-English description and any validation errors."], ["Preview runs", "Choose a timezone to see the next run times, including around daylight saving changes."]],
    faqs: [
      ["Which cron format is supported?", "Standard five-field Unix cron: minute, hour, day of month, month and day of week. Quartz expressions with seconds or years, and characters such as L, W, # and ?, are not supported."],
      ["How are day of month and day of week combined?", "As in Vixie cron: if both are restricted, a run happens when either one matches. For example, 0 9 1 * 1 runs on the 1st and on every Monday."],
      ["What happens during daylight saving changes?", "Runs at times that do not exist when clocks go forward are skipped. When clocks go back, a repeated time runs once, at its first occurrence. Real schedulers can behave differently, so check yours."],
    ],
    example: "0 9 * * 1-5 means 09:00 on weekdays. With Asia/Kolkata selected, the preview lists the next five weekday mornings at 09:00 IST, with the matching UTC times.",
    limitation: "Next run times are computed in your browser for the chosen timezone. Your scheduler's timezone setting and DST rules decide when jobs actually run.",
    related: ["timestamp-converter", "time-converter", "uuid-generator", "http-status-codes"],
  },
  {
    id: "timestamp-converter", slug: "timestamp-converter", name: "Unix Timestamp Converter", group: "Generators", icon: Timer,
    description: "Convert Unix timestamps in seconds or milliseconds to dates, and dates to timestamps, across timezones.",
    seoTitle: "Unix Timestamp Converter – Epoch to Date and Back",
    seoDescription: "Convert Unix epoch timestamps in seconds, milliseconds, microseconds or nanoseconds to ISO 8601, UTC and local time, and convert dates in any timezone to timestamps.",
    keywords: "unix timestamp epoch converter seconds milliseconds iso 8601 date to timestamp",
    steps: [["Enter a timestamp or date", "Paste an epoch value or pick a date and time."], ["Confirm the unit and timezone", "The detected unit is shown, not assumed. Choose seconds, milliseconds or another unit, and a timezone."], ["Copy the result", "Copy ISO 8601, UTC, local or timestamp values."]],
    faqs: [
      ["How do I know if a timestamp is in seconds or milliseconds?", "Current dates are 10 digits in seconds and 13 digits in milliseconds. The converter suggests a unit from the length, but you choose it so results are never silently misread."],
      ["What about times that do not exist because of daylight saving?", "When a local time is skipped or repeated, the converter says so and shows the possible instants, instead of picking one silently."],
      ["Is a Unix timestamp timezone-dependent?", "No. It counts seconds since 1970-01-01T00:00:00Z. Only the displayed local date depends on the timezone."],
    ],
    example: "1765000000 in seconds is 2025-12-06T05:46:40Z, which is 11:16:40 in Asia/Kolkata. Read as milliseconds, the same digits would be a date in January 1970.",
    limitation: "Leap seconds are not represented, as is standard for Unix time. Dates must fall within ±273,790 years of 1970.",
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
