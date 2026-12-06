"use client";

import { sampleXml } from "@/src/components/tools/processors/developer/xml";
import { FormatterWorkspace } from "../formatter-view";

export default function XmlFormatter() {
  return <FormatterWorkspace config={{
    languages: [["xml", "XML"]],
    editorLanguage: () => "xml",
    accept: ".xml,.svg,.xsd,.xsl,.xslt,.rss,.atom,.plist,.config,text/xml,application/xml",
    extension: () => "xml",
    minify: true,
    samples: { xml: sampleXml },
    notice: "This checks well-formedness only, not DTD or XML Schema validity. External entities and DOCTYPE resources are never resolved, and entity references are kept exactly as written. Mixed content and xml:space=\"preserve\" elements keep their exact whitespace.",
  }} />;
}
