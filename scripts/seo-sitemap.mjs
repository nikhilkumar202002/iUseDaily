import { SaxesParser } from "saxes";

const sitemapNamespace = "http://www.sitemaps.org/schemas/sitemap/0.9";

export function sitemapLocations(xml) {
  const entries = [];
  const stack = [];
  const parser = new SaxesParser({ xmlns: true });
  let locations;
  let loc;
  parser.on("opentag", (tag) => {
    stack.push(tag.uri === sitemapNamespace ? tag.local : "");
    if (stack.length === 1 && stack[0] !== "urlset") throw new Error("Expected a sitemap urlset");
    if (stack.join("/") === "urlset/url") locations = [];
    if (stack.join("/") === "urlset/url/loc") loc = "";
  });
  const append = (value) => {
    if (loc !== undefined) loc += value;
  };
  parser.on("text", append);
  parser.on("cdata", append);
  parser.on("closetag", () => {
    const path = stack.join("/");
    if (path === "urlset/url/loc") {
      locations.push(loc.trim());
      loc = undefined;
    }
    if (path === "urlset/url") {
      if (locations.length !== 1 || !locations[0]) {
        throw new Error("Sitemap entry must have one nonempty <loc>");
      } else {
        entries.push(locations[0]);
      }
    }
    stack.pop();
  });
  parser.write(xml).close();
  return entries;
}

