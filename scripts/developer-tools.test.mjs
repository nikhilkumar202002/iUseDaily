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
