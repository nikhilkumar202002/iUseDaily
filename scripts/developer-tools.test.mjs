import assert from "node:assert/strict";
import test from "node:test";
import { parseJson, stringifyJson, toJs, fromJs, searchJson, JsonSyntaxError, isExactNumber, canonicalNumber } from "../src/components/tools/processors/developer/json.ts";
import { compareJson, breakingLevel, differenceReport } from "../src/components/tools/processors/developer/json-compare.ts";
import { jsonToTypeScript } from "../src/components/tools/processors/developer/json-to-typescript.ts";
import { textToBase64, base64ToBytes, bytesToText, urlEncode, urlDecode, parseQuery, buildQuery } from "../src/components/tools/processors/developer/encoding.ts";
import { decodeJwt, jwtStatus } from "../src/components/tools/processors/developer/jwt.ts";
import { hashText, hmac, keyBytes, uuidV4, uuidV7, uuidV7Time, uuidPattern, generateUuids, normalizeChecksum } from "../src/components/tools/processors/developer/crypto.ts";
import { zonedToUtc, zonedParts, detectTimestampUnit, timestampToMs, parseDateString, zoneOffsetMinutes } from "../src/components/tools/processors/developer/time.ts";
import { runRegex, compileRegex } from "../src/components/tools/processors/developer/regex.ts";
import { formatXml, minifyXml, validateXml } from "../src/components/tools/processors/developer/xml.ts";
import { minifyCss } from "../src/components/tools/processors/developer/format.ts";

const b64url = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");

test("JSON parser keeps large integers and precise decimals exactly", () => {
  const { root, imprecise } = parseJson('{"id": 9007199254740993, "price": 0.1000000000000000055511151231257827, "n": 1.50, "e": 1E400}');
  const out = stringifyJson(root, { indent: 0 });
  assert.equal(out, '{"id":9007199254740993,"price":0.1000000000000000055511151231257827,"n":1.50,"e":1E400}');
  assert.deepEqual(imprecise, ["9007199254740993", "0.1000000000000000055511151231257827", "1E400"]);
  assert.equal(isExactNumber("1.50"), true);
  assert.equal(canonicalNumber("1.50"), canonicalNumber("15e-1"));
  assert.equal(toJs(parseJson("123456789012345678901").root, { bigint: true }), 123456789012345678901n);
});

test("JSON parser reports invalid input with line and column", () => {
  const cases = [
    ['{"a": 1,}', /Trailing comma/],
    ["{'a': 1}", /double quotes/],
    ['{"a": 01}', /Invalid number/],
    ['{"a": "x\ny"}', /Control characters/],
    ["[1, 2] 3", /after the JSON value/],
    ["", /empty/],
    ['{"a": tru}', /Unexpected/],
    ["// c\n{}", /Comments/],
    ['"\\x"', /escape/],
  ];
  for (const [input, message] of cases) {
    assert.throws(() => parseJson(input), (error) => error instanceof JsonSyntaxError && message.test(error.message), input);
  }
  try {
    parseJson('{\n  "a": 1\n  "b": 2\n}');
  } catch (error) {
    assert.equal(error.line, 3);
    assert.equal(error.column, 3);
  }
});

test("JSON parser detects duplicate keys and keeps both members", () => {
  const { root, duplicates } = parseJson('{"a": 1, "nested": {"x": 1, "x": 2, "x": 3}, "a": 2}');
  assert.deepEqual(duplicates.map(({ path, key, count }) => [path, key, count]).sort(), [["$", "a", 2], ["$.nested", "x", 3]]);
  assert.equal(stringifyJson(root, { indent: 0 }), '{"a":1,"nested":{"x":1,"x":2,"x":3},"a":2}');
});

test("JSON parser enforces nesting and size limits and resists prototype pollution", () => {
  assert.throws(() => parseJson("[".repeat(300) + "]".repeat(300)), /deeper than 256/);
  assert.throws(() => parseJson("1", { characters: 0, depth: 5, nodes: 10 }), /larger than/);
  const value = toJs(parseJson('{"__proto__": {"polluted": true}, "constructor": {"prototype": {"x": 1}}}').root);
  assert.equal({}.polluted, undefined);
  assert.equal(Object.getPrototypeOf(value), Object.prototype);
  assert.deepEqual(Object.keys(value), ["__proto__", "constructor"]);
  const ast = fromJs(value);
  assert.equal(stringifyJson(ast, { indent: 0 }), '{"__proto__":{"polluted":true},"constructor":{"prototype":{"x":1}}}');
});

test("JSON formatting supports indentation, tabs, minify and sorting", () => {
  const { root } = parseJson('{"b": [1, {"d": null, "c": true}], "a": "é"}');
  assert.equal(stringifyJson(root, { indent: 2, sortKeys: true }), '{\n  "a": "é",\n  "b": [\n    1,\n    {\n      "c": true,\n      "d": null\n    }\n  ]\n}');
  assert.match(stringifyJson(root, { indent: "\t" }), /^\{\n\t"b"/);
  assert.equal(searchJson(root, "c").map(({ path }) => path).join(), "$.b[1].c");
});

test("Structural JSON comparison handles nesting, arrays and numbers", () => {
  const a = parseJson('{"id": 1, "name": "A", "tags": ["x", "y"], "price": 1.50, "meta": {"v": 1, "old": true}, "items": [{"id": 1, "q": 1}, {"id": 2, "q": 2}]}').root;
  const b = parseJson('{"name": "B", "id": 1, "tags": ["y", "x"], "price": 1.5, "meta": {"v": "1", "new": 1}, "items": [{"id": 2, "q": 3}, {"id": 1, "q": 1}]}').root;
  const byIndex = compareJson(a, b, { arrayMode: "index" });
  assert.equal(byIndex.summary.type, 1);
  assert.ok(byIndex.differences.some((d) => d.kind === "changed" && d.path === "$.name"));
  assert.ok(!byIndex.differences.some((d) => d.path === "$.price"), "1.50 equals 1.5");
  assert.ok(byIndex.differences.some((d) => d.kind === "removed" && d.path === "$.meta.old"));
  assert.ok(byIndex.differences.some((d) => d.kind === "added" && d.path === "$.meta.new"));
  const unordered = compareJson(a, b, { arrayMode: "unordered" });
  assert.ok(!unordered.differences.some((d) => d.path.startsWith("$.tags")));
  const keyed = compareJson(a, b, { arrayMode: "key", arrayKey: "id" });
  assert.deepEqual(keyed.differences.filter((d) => d.path.startsWith("$.items")).map((d) => [d.kind, d.path]), [["changed", "$.items[id=2].q"]]);
  const same = compareJson(parseJson('{"a":1,"b":2}').root, parseJson('{"b":2,"a":1}').root, { arrayMode: "index", reportKeyOrder: true });
  assert.equal(same.structurallyEqual, true);
  assert.equal(same.textuallyEqual, false);
  assert.equal(same.summary.order, 1);
  assert.equal(breakingLevel(byIndex.differences.find((d) => d.kind === "type")).level, "breaking");
  assert.match(differenceReport(byIndex), /\[type\] \$\.meta\.v/);
});

test("JSON to TypeScript produces valid, merged declarations", () => {
  const { root } = parseJson('{"id": 1, "user-name": "a", "tags": ["x"], "items": [{"sku": "1", "qty": 1}, {"sku": "2", "note": null}], "mixed": [1, "a", null], "empty": [], "nested": {"deep": {"ok": true}}}');
  const ts = jsonToTypeScript(root, { rootName: "order response" });
  assert.match(ts, /^export interface OrderResponse \{/);
  assert.match(ts, /"user-name": string;/);
  assert.match(ts, /items: Item\[\];/);
  assert.match(ts, /interface Item \{\n  sku: string;\n  qty\?: number;\n  note\?: null;\n\}/);
  assert.match(ts, /mixed: \(number \| string \| null\)\[\];/);
  assert.match(ts, /empty: unknown\[\];/);
  assert.match(ts, /interface Deep \{/);
  const alias = jsonToTypeScript(parseJson("[1, 2]").root, { declaration: "type", readonly: true });
  assert.equal(alias, "export type Root = number[];\n");
  assert.match(jsonToTypeScript(parseJson('{"a": {"b": 1}}').root, { declaration: "type", readonly: true }), /export type Root = \{\n  readonly a: A;\n\};/);
});

test("Base64 handles UTF-8, Base64URL and malformed input", () => {
  assert.equal(textToBase64("héllo ✓"), "aMOpbGxvIOKckw==");
  assert.equal(textToBase64("héllo ✓", true), "aMOpbGxvIOKckw");
  assert.equal(bytesToText(base64ToBytes("aMOpbGxvIOKckw")).text, "héllo ✓");
  assert.equal(bytesToText(base64ToBytes("+/+/")).validUtf8, false);
  assert.throws(() => base64ToBytes("ab$d"), /not a Base64 character/);
  assert.throws(() => base64ToBytes("a=bc"), /Padding/);
  assert.throws(() => base64ToBytes("abcde"), /length/);
  assert.throws(() => base64ToBytes("a-b+"), /mixes/);
  assert.throws(() => base64ToBytes("a-bc", "standard"), /Base64URL/);
});

test("URL encoding distinguishes component and URI modes and keeps repeated params", () => {
  assert.equal(urlEncode("a b&c/é", "component"), "a%20b%26c%2F%C3%A9");
  assert.equal(urlEncode("https://x.test/a b?q=1&r=é", "uri"), "https://x.test/a%20b?q=1&r=%C3%A9");
  assert.throws(() => urlDecode("100%", "component"), /Malformed escape/);
  assert.throws(() => urlEncode("\uD800", "component"), /surrogate/);
  const parsed = parseQuery("https://x.test/p?tag=a&tag=b&q=hello+world&e=%E2%9C%93#top");
  assert.deepEqual(parsed.params, [{ key: "tag", value: "a" }, { key: "tag", value: "b" }, { key: "q", value: "hello world" }, { key: "e", value: "✓" }]);
  assert.equal(parsed.hash, "#top");
  assert.equal(buildQuery(parsed.base, parsed.params, parsed.hash), "https://x.test/p?tag=a&tag=b&q=hello%20world&e=%E2%9C%93#top");
});

test("JWT decoder reads claims, flags issues and never verifies", () => {
  const token = `${b64url({ alg: "HS256", typ: "JWT" })}.${b64url({ iss: "https://auth.example.com", sub: "u1", aud: ["a", "b"], iat: 1700000000, exp: 1700003600 })}.sig`;
  const decoded = decodeJwt(`Bearer ${token}`);
  assert.equal(decoded.algorithm, "HS256");
  assert.deepEqual(decoded.audience, ["a", "b"]);
  assert.equal(decoded.times.find((t) => t.claim === "exp").iso, "2023-11-14T23:13:20.000Z");
  assert.equal(jwtStatus(decoded, 1700000000 * 1000).state, "valid-window");
  assert.equal(jwtStatus(decoded, 1800000000 * 1000).state, "expired");
  assert.throws(() => decodeJwt("abc.def"), /3 segments/);
  assert.throws(() => decodeJwt("a.b.c.d.e"), /JWE/);
  assert.throws(() => decodeJwt(`${b64url({ alg: "none" })}.bm90LWpzb24.`), /payload is not a JSON object/);
  assert.throws(() => decodeJwt("eyJ+.eyJ.x"), /Base64URL/);
  const none = decodeJwt(`${b64url({ alg: "none" })}.${b64url({ exp: "soon" })}.`);
  assert.ok(none.warnings.some((w) => /unsecured/.test(w)));
  assert.ok(none.warnings.some((w) => /NumericDate/.test(w)));
});

test("Hash and HMAC match published test vectors", async () => {
  assert.equal((await hashText("SHA-256", "abc")).hex, "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
  assert.equal((await hashText("SHA-1", "abc")).hex, "a9993e364706816aba3e25717850c26c9cd0d89d");
  assert.equal((await hashText("SHA-512", "")).hex.slice(0, 16), "cf83e1357eefb8bd");
  assert.equal((await hashText("SHA-384", "abc")).hex.slice(0, 16), "cb00753f45a35e8b");
  // RFC 4231 test case 2
  const mac = await hmac("SHA-256", keyBytes("Jefe", "text"), "what do ya want for nothing?");
  assert.equal(mac.hex, "5bdcc146bf60754e6a042426089575c75a003f089d2739839dec58b964ec3843");
  const mac512 = await hmac("SHA-512", keyBytes("4a656665", "hex"), "what do ya want for nothing?");
  assert.equal(mac512.hex.slice(0, 16), "164b7a7bfcf819e2");
  await assert.rejects(hmac("SHA-256", new Uint8Array(), "x"), /secret key/);
  assert.throws(() => keyBytes("abc", "hex"), /even number/);
  assert.equal(normalizeChecksum("BA7816BF  file.txt"), "ba7816bf");
});

test("UUIDs use the correct versions, variants and ordering", () => {
  assert.equal(uuidPattern.exec(uuidV4())[1], "4");
  const v7 = uuidV7(1765000000000);
  assert.equal(uuidPattern.exec(v7)[1], "7");
  assert.equal(uuidV7Time(v7), 1765000000000);
  const batch = Array.from({ length: 200 }, () => uuidV7(1765000000001));
  assert.deepEqual([...batch].sort(), batch, "v7 values in the same millisecond stay ordered");
  assert.equal(new Set(generateUuids(4, 1000)).size, 1000);
  assert.equal(generateUuids(4, 50_000).length, 10_000);
});

test("Timezone conversion reports DST gaps and overlaps", () => {
  const gap = zonedToUtc({ year: 2026, month: 3, day: 8, hour: 2, minute: 30, second: 0 }, "America/New_York");
  assert.equal(gap.kind, "nonexistent");
  const overlap = zonedToUtc({ year: 2026, month: 11, day: 1, hour: 1, minute: 30, second: 0 }, "America/New_York");
  assert.equal(overlap.kind, "ambiguous");
  assert.equal(new Date(overlap.earlier).toISOString(), "2026-11-01T05:30:00.000Z");
  assert.equal(new Date(overlap.later).toISOString(), "2026-11-01T06:30:00.000Z");
  const ist = zonedToUtc({ year: 2026, month: 12, day: 6, hour: 15, minute: 0, second: 0 }, "Asia/Kolkata");
  assert.equal(new Date(ist.ms).toISOString(), "2026-12-06T09:30:00.000Z");
  assert.equal(zoneOffsetMinutes(Date.UTC(2026, 0, 1), "Asia/Kolkata"), 330);
  assert.equal(zonedParts(Date.UTC(2026, 11, 6, 0, 0), "UTC").weekday, 0);
});

test("Timestamp parsing never silently assumes a unit", () => {
  assert.equal(detectTimestampUnit("1765000000").unit, "seconds");
  assert.equal(detectTimestampUnit("1765000000000").unit, "milliseconds");
  assert.equal(detectTimestampUnit("1765000000000000").unit, "microseconds");
  assert.equal(timestampToMs("1765000000", "seconds"), 1765000000000);
  assert.equal(timestampToMs("1765000000123456789", "nanoseconds"), 1765000000123);
  assert.throws(() => timestampToMs("12a", "seconds"), /number/);
  assert.throws(() => timestampToMs("99999999999999999", "seconds"), /outside the range/);
  assert.equal(parseDateString("2026-12-06T09:30:00+05:30").ms, Date.UTC(2026, 11, 6, 4, 0));
  assert.equal(parseDateString("2026-12-06T09:30:00").hasOffset, false);
});

test("Regex runner returns groups, replacements and readable errors", () => {
  const result = runRegex({ pattern: "(?<y>\\d{4})-(\\d{2})", flags: "g", text: "2026-12 and 2027-01", replacement: "$2/$<y>" });
  assert.equal(result.matches.length, 2);
  assert.deepEqual(result.matches[0].groups.map(({ name, value }) => [name, value]), [["y", "2026"], [undefined, "12"]]);
  assert.equal(result.replaced, "12/2026 and 01/2027");
  assert.equal(runRegex({ pattern: "a", flags: "", text: "aaa" }).matches.length, 1);
  assert.equal(runRegex({ pattern: "", flags: "g", text: "ab" }).matches.length, 3);
  assert.throws(() => compileRegex("(", "g"), /Unterminated group|missing \)/i);
  assert.throws(() => compileRegex("a", "gg"), /repeated/);
  assert.throws(() => compileRegex("a", "uv"), /cannot be combined/);
});

test("XML formatter validates, preserves mixed content and never expands entities", () => {
  const formatted = formatXml('<a><b x="1">t</b><c>mixed <i>text</i> here</c><d xml:space="preserve">  keep  </d><e/></a>');
  assert.equal(formatted, '<a>\n  <b x="1">t</b>\n  <c>mixed <i>text</i> here</c>\n  <d xml:space="preserve">  keep  </d>\n  <e/>\n</a>\n');
  assert.equal(minifyXml("<a>\n  <b> x </b>\n</a>"), "<a><b> x </b></a>");
  assert.equal(validateXml("<a><b></a>").valid, false);
  assert.match(validateXml("<a><b></a>").message, /does not match/);
  assert.match(validateXml("<a x='1' x='2'/>").message, /Duplicate attribute/);
  assert.match(validateXml("<a/><b/>").message, /one root/);
  assert.match(validateXml("<a>&nbsp;</a>").message, /Undefined entity/);
  assert.match(validateXml("<a>AT&T</a>").message, /entity reference/);
  const xxe = '<?xml version="1.0"?>\n<!DOCTYPE r [<!ENTITY x SYSTEM "file:///etc/passwd">]>\n<r>&x;</r>';
  assert.equal(validateXml(xxe).valid, true);
  assert.match(formatXml(xxe), /<r>&x;<\/r>/, "entity reference is kept, not resolved");
});

test("CSS minifier keeps strings and significant spaces", () => {
  assert.equal(minifyCss('/* c */ a  :hover , b > c { content: "a  ;  b" ; margin: calc(1px + 2px) ; }'), 'a :hover,b>c{content: "a  ;  b";margin: calc(1px + 2px)}');
});

import { jsonToCsv, csvToJson } from "../src/components/tools/processors/developer/csv-json.ts";
import { yamlToJson, jsonToYaml } from "../src/components/tools/processors/developer/yaml-json.ts";
import { parseCron, nextRuns, describeCron } from "../src/components/tools/processors/developer/cron.ts";
import { diffCode, unifiedPatch } from "../src/components/tools/processors/developer/code-diff.ts";
import { buildCurl, quotePosix, quotePowerShell, validateRequest } from "../src/components/tools/processors/developer/curl.ts";
import { convertCssUnit, defaultUnitContext, gradientCss, shadowCss, colorWithAlpha } from "../src/components/tools/processors/developer/css-tools.ts";
import { generateMockData, toSqlInserts, sqlLiteral } from "../src/components/tools/processors/developer/mock-data.ts";
import { httpStatuses, searchStatuses } from "../src/components/tools/processors/developer/http-status.ts";
import { developerTools } from "../app/config/developer-tools.ts";
import { developerToolContent } from "../app/config/developer-tool-content.ts";
import { tools } from "../app/config/tools.ts";

test("JSON to CSV protects formulas, keeps exact numbers and round-trips", () => {
  const root = parseJson('[{"name":"=SUM(A1)","n":-5,"big":12345678901234567890,"tags":["a","b"]},{"name":"Bob, Jr.","n":2}]').root;
  const { csv, columns } = jsonToCsv(root, { delimiter: ",", arrays: "json", flatten: true, header: true });
  assert.deepEqual(columns, ["name", "n", "big", "tags"]);
  const lines = csv.trim().split(/\r?\n/);
  assert.ok(lines[1].startsWith("'=SUM(A1),-5,12345678901234567890,"), lines[1]);
  assert.ok(lines[2].startsWith('"Bob, Jr.",2'));
  const back = csvToJson("id,user.name,zip\n1,Asha,00123\n2,,\n", { header: true, inferTypes: true, emptyAsNull: true, unflatten: true });
  assert.deepEqual(back.records, [{ id: 1, user: { name: "Asha" }, zip: "00123" }, { id: 2, user: { name: null }, zip: null }]);
  const polluted = csvToJson("__proto__.x\n1\n", { header: true, inferTypes: false, emptyAsNull: false, unflatten: true });
  assert.equal({}.x, undefined);
  assert.equal(Object.getPrototypeOf(polluted.records[0]), Object.prototype);
});

test("YAML conversion rejects custom tags, limits aliases and keeps big integers", async () => {
  const ok = await yamlToJson("id: 12345678901234567890\nlist: [1, two]\nflag: true\n", 2);
  assert.equal(ok.json, '{\n  "id": 12345678901234567890,\n  "list": [\n    1,\n    "two"\n  ],\n  "flag": true\n}\n');
  const tagged = await yamlToJson("x: !!js/function 'function () {}'\n", 2);
  assert.ok(tagged.error, "custom tag should be rejected");
  const duplicate = await yamlToJson("a: 1\na: 2\n", 2);
  assert.ok(duplicate.error);
  const bomb = ["a: &a [x, x, x, x, x, x, x, x, x]", ...Array.from({ length: 8 }, (_, i) => `${String.fromCharCode(98 + i)}: &${String.fromCharCode(98 + i)} [*${String.fromCharCode(97 + i)}, *${String.fromCharCode(97 + i)}, *${String.fromCharCode(97 + i)}, *${String.fromCharCode(97 + i)}, *${String.fromCharCode(97 + i)}, *${String.fromCharCode(97 + i)}, *${String.fromCharCode(97 + i)}, *${String.fromCharCode(97 + i)}, *${String.fromCharCode(97 + i)}]`)].join("\n");
  await assert.rejects(() => yamlToJson(bomb, 2));
  const yaml = await jsonToYaml(parseJson('{"n": 9007199254740993, "s": "yes"}').root, 2);
  assert.equal(yaml, '"n": 9007199254740993\ns: "yes"\n');
});

test("Cron parser follows Vixie rules, rejects Quartz and handles DST", () => {
  assert.throws(() => parseCron("0 0 12 * * ?"), /Quartz/);
  assert.throws(() => parseCron("0 0 L * *"));
  assert.doesNotThrow(() => parseCron("0 0 * JUL/2 *"));
  // Day-of-month OR day-of-week when both are restricted.
  const either = parseCron("0 0 13 * 5");
  const from = Date.UTC(2026, 1, 1);
  const runs = nextRuns(either, from, "UTC", 4).map((ms) => new Date(ms).toISOString().slice(0, 10));
  assert.deepEqual(runs, ["2026-02-06", "2026-02-13", "2026-02-20", "2026-02-27"]);
  // 02:30 does not exist on 2026-03-08 in New York; it is skipped.
  const spring = nextRuns(parseCron("30 2 * * *"), Date.UTC(2026, 2, 7, 12), "America/New_York", 2);
  assert.deepEqual(spring.map((ms) => new Date(ms).toISOString()), ["2026-03-09T06:30:00.000Z", "2026-03-10T06:30:00.000Z"]);
  // 01:30 happens twice on 2026-11-01; it runs once.
  const fall = nextRuns(parseCron("30 1 * * *"), Date.UTC(2026, 10, 1, 0), "America/New_York", 2);
  assert.deepEqual(fall.map((ms) => new Date(ms).toISOString()), ["2026-11-01T05:30:00.000Z", "2026-11-02T06:30:00.000Z"]);
  assert.equal(describeCron(parseCron("0 9 * * 1-5")), "At 09:00, on Monday through Friday.");
  assert.deepEqual(nextRuns(parseCron("0 0 31 2 *"), from, "UTC", 3), []);
});

test("Code diff pairs changed lines and produces a patch", () => {
  const diff = diffCode("a\nb\nc\n", "a\nB\nc\nd\n", false);
  assert.deepEqual([diff.added, diff.removed, diff.changed, diff.unchanged], [1, 0, 1, 2]);
  assert.equal(diffCode("  x = 1\n", "x = 1 \n", true).identical, true);
  assert.equal(diffCode("x  = 1\n", "x = 1\n", true).identical, false);
  const patch = unifiedPatch("a\nb\n", "a\nc\n", ["f.txt", "f.txt"], false);
  assert.match(patch, /--- a\/f\.txt/);
  assert.match(patch, /-b\n\+c/);
});

test("cURL builder quotes values safely for each shell", () => {
  assert.equal(quotePosix("it's $HOME `x`"), `'it'\\''s $HOME \`x\`'`);
  assert.equal(quotePowerShell("it's $env:X"), `'it''s $env:X'`);
  const request = {
    method: "POST", url: "https://api.example.com/items", query: [{ key: "q", value: "a b&c" }], headers: [{ key: "Accept", value: "application/json" }],
    body: { kind: "json", text: '{"note":"it\'s"}', form: [] }, auth: { kind: "bearer", token: "t0k", username: "", password: "" },
    options: { followRedirects: false, includeHeaders: false, insecure: false, compressed: false, multiline: false },
  };
  assert.equal(buildCurl(request, "posix"),
    `curl -X POST -H 'Accept: application/json' -H 'Authorization: Bearer t0k' -H 'Content-Type: application/json' --data-raw '{"note":"it'\\''s"}' 'https://api.example.com/items?q=a%20b%26c'`);
  assert.equal(buildCurl({ ...request, method: "HEAD", body: { kind: "none", text: "", form: [] }, auth: { kind: "none", token: "", username: "", password: "" } }, "powershell"),
    `curl.exe -I -H 'Accept: application/json' 'https://api.example.com/items?q=a%20b%26c'`);
  assert.ok(validateRequest({ ...request, url: "file:///etc/passwd" }).length > 0);
});

test("CSS helpers convert units and build gradients and shadows", () => {
  const values = convertCssUnit(24, "px", defaultUnitContext);
  assert.equal(values.rem, 1.5);
  assert.equal(values["%"], 2);
  assert.throws(() => convertCssUnit(1, "rem", { ...defaultUnitContext, rootFontSize: 0 }));
  assert.equal(colorWithAlpha("#FFF", 0.5), "rgba(255, 255, 255, 0.5)");
  assert.equal(gradientCss({ type: "linear", angle: -45, shape: "circle", position: "center", stops: [{ id: "b", color: "#000000", alpha: 1, position: 100 }, { id: "a", color: "#ffffff", alpha: 1, position: 0 }] }),
    "linear-gradient(315deg, #ffffff 0%, #000000 100%)");
  assert.equal(shadowCss([{ id: "a", x: 0, y: 2, blur: 4, spread: 0, color: "#000000", opacity: 0.2, inset: true }]), "inset 0px 2px 4px 0px rgba(0, 0, 0, 0.2)");
  assert.equal(shadowCss([]), "none");
});

test("Mock data is deterministic, fictional and safely escaped for SQL", () => {
  const fields = [{ id: "1", name: "id", type: "sequence" }, { id: "2", name: "email", type: "email" }, { id: "3", name: "uuid", type: "uuid" }, { id: "4", name: "note", type: "constant", options: "it's" }];
  const a = generateMockData(fields, 50, 7);
  assert.deepEqual(a, generateMockData(fields, 50, 7));
  assert.notDeepEqual(a, generateMockData(fields, 50, 8));
  assert.ok(a.every((row) => /@example\.(com|org|net)$/.test(row.email) && uuidPattern.test(row.uuid)));
  assert.equal(generateMockData(fields, 999999, 1).length, 10000);
  assert.throws(() => generateMockData([{ id: "1", name: "x", type: "text" }, { id: "2", name: "x", type: "text" }], 1, 1), /unique/);
  assert.equal(sqlLiteral("it's"), "'it''s'");
  assert.match(toSqlInserts('t"x', a.slice(0, 1)), /^INSERT INTO "t""x" \("id", "email", "uuid", "note"\) VALUES\n  \(1, '/);
});

test("HTTP status reference is consistent and searchable", () => {
  const codes = httpStatuses.filter(({ status }) => status !== "unofficial").map(({ code }) => code);
  assert.equal(new Set(codes).size, codes.length);
  for (const code of [200, 201, 204, 301, 302, 304, 400, 401, 403, 404, 409, 418, 422, 429, 500, 502, 503, 504]) assert.ok(codes.includes(code), String(code));
  assert.ok(httpStatuses.every((status) => status.meaning && status.causes && status.guidance && status.source));
  assert.equal(searchStatuses("too many", "4")[0]?.code, 429);
});

test("Developer registry is complete and links only to existing tools", () => {
  const ids = new Set(tools.map(({ id }) => id));
  assert.equal(developerTools.length, 28);
  assert.equal(new Set(developerTools.map(({ slug }) => slug)).size, 28);
  assert.deepEqual(Object.keys(developerToolContent).sort(), developerTools.map(({ id }) => id).sort());
  for (const tool of developerTools) {
    assert.ok(ids.has(tool.id), tool.id);
    assert.equal(tools.find(({ id }) => id === tool.id).href, `/tools/developer/${tool.slug}`);
    for (const related of tool.related) assert.ok(ids.has(related), `${tool.id} → ${related}`);
    assert.ok(tool.seoTitle.length <= 70, `${tool.id} title length ${tool.seoTitle.length}`);
    assert.ok(tool.seoDescription.length <= 170, `${tool.id} description length ${tool.seoDescription.length}`);
    const content = developerToolContent[tool.id];
    assert.ok(content && content.faqs.length >= 3 && content.steps.length >= 3 && content.example && content.limitation, tool.id);
  }
});
