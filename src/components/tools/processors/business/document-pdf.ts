import {
  calculateDocument,
  documentFields,
  documentNumber,
  type BusinessDocument,
} from "./document";
import {
  businessPdf,
  hexRgb,
  paperSizes,
  pointsPerMm,
  rasterBytes,
  wrapLines,
} from "./pdf";

export async function renderDocument(
  doc: BusinessDocument,
  fontSource?: Parameters<typeof businessPdf>[1],
) {
  const { pdf, text, rgb } = await businessPdf(JSON.stringify(doc), fontSource);
  const [mmW, mmH] = paperSizes[doc.style.paper];
  const width = mmW * pointsPerMm,
    height = mmH * pointsPerMm;
  const margin = 32,
    body = width - margin * 2,
    bottom = height - 43;
  const black = rgb(0.08, 0.12, 0.18),
    muted = rgb(0.27, 0.32, 0.39),
    white = rgb(1, 1, 1),
    pale = rgb(0.94, 0.96, 0.98);
  const brand = hexRgb(doc.style.color),
    accent = rgb(...brand);
  const luminance = brand.map((value) =>
    value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4,
  );
  const headingInk =
    luminance[0] * 0.2126 + luminance[1] * 0.7152 + luminance[2] * 0.0722 >
    0.175
      ? black
      : white;
  const totals = calculateDocument(doc);
  const heading = doc.details.heading.trim() || doc.type;
  const number = documentNumber(doc);
  const isReceipt = doc.type === "Payment receipt",
    delivery = doc.type === "Delivery note";
  const fields = documentFields[doc.type];
  const title = number ? `${heading} ${number}` : heading;
  pdf.setTitle(title);
  pdf.setProducer("iUseDaily");
  const image = async (data: string) =>
    data
      ? data.startsWith("data:image/png")
        ? pdf.embedPng(rasterBytes(data))
        : pdf.embedJpg(rasterBytes(data))
      : undefined;
  const [logo, signature] = await Promise.all([
    image(doc.company.logo),
    image(doc.company.signature),
  ]);
  let page = pdf.addPage([width, height]),
    y = margin;

  function write(
    value: string,
    x: number,
    top: number,
    size = 10,
    color = black,
  ) {
    text.draw(page, value, { x, y: height - top - size, color, size });
  }
  function rect(top: number, h: number, color = pale) {
    page.drawRectangle({
      x: margin,
      y: height - top - h,
      width: body,
      height: h,
      color,
    });
  }
  function line(top: number) {
    page.drawLine({
      start: { x: margin, y: height - top },
      end: { x: width - margin, y: height - top },
      color: rgb(0.83, 0.86, 0.9),
      thickness: 0.5,
    });
  }
  function nextPage() {
    page = pdf.addPage([width, height]);
    y = margin;
    for (const part of wrapLines(title, body, (v) => text.measure(v, 11))) {
      write(part, margin, y, 11, muted);
      y += 14;
    }
    line(y + 4);
    y += 13;
  }
  function ensure(amount: number) {
    if (y + amount > bottom) nextPage();
  }
  function block(
    value: string,
    { size = 10, indent = 0, before = 0, after = 5, color = black } = {},
  ) {
    if (!value) return;
    const wrapped = wrapLines(value, body - indent, (part) =>
      text.measure(part, size),
    );
    ensure(size + 3 + before);
    y += before;
    for (const part of wrapped) {
      ensure(size + 3);
      write(part, margin + indent, y, size, color);
      y += size + 3;
    }
    y += after;
  }

  if (logo) {
    const dimensions = logo.scaleToFit(92, 53);
    page.drawImage(logo, {
      ...dimensions,
      x:
        doc.style.logoPosition === "Right"
          ? width - margin - dimensions.width
          : margin,
      y: height - y - dimensions.height,
    });
    y += dimensions.height + 10;
  }
  const heads = wrapLines(heading, body - 20, (part) => text.measure(part, 22));
  if (doc.style.template === "Modern") rect(y, heads.length * 27 + 20, accent);
  for (const head of heads) {
    write(
      head,
      margin + (doc.style.template === "Modern" ? 10 : 0),
      y + 8,
      22,
      doc.style.template === "Modern" ? headingInk : black,
    );
    y += 27;
  }
  y += 22;
  if (doc.style.template === "Corporate") {
    line(y - 5);
    line(y - 2);
  }
  block(
    [
      number && `Number ${number}`,
      doc.details.issue && `Issued ${doc.details.issue}`,
      fields.due && doc.details.due && `Due ${doc.details.due}`,
      fields.valid && doc.details.valid && `Valid through ${doc.details.valid}`,
      doc.details.reference && `Reference ${doc.details.reference}`,
      fields.order &&
        doc.details.purchaseOrder &&
        `PO reference ${doc.details.purchaseOrder}`,
    ]
      .filter(Boolean)
      .join("  •  "),
    { color: muted },
  );
  const address = (heading: string, lines: (string | false)[]) => {
    const value = lines.filter(Boolean).join("\n");
    if (value) {
      block(heading, { size: 11, before: 5, after: 2 });
      block(value, { color: muted });
    }
  };
  address(doc.type === "Purchase order" ? "Buyer" : "From", [
    doc.company.name,
    doc.company.address,
    doc.company.country,
    doc.company.email,
    doc.company.phone,
    doc.company.website,
    doc.company.taxId && `Tax registration ${doc.company.taxId}`,
    doc.company.registration &&
      `Company registration ${doc.company.registration}`,
  ]);
  address(doc.type === "Purchase order" ? "Supplier" : "To", [
    doc.customer.name,
    doc.customer.company,
    doc.customer.billing,
    doc.customer.email,
    doc.customer.phone,
    doc.customer.contact && `Contact ${doc.customer.contact}`,
    doc.customer.taxId && `Tax registration ${doc.customer.taxId}`,
  ]);
  address("Ship to", [fields.delivery && doc.customer.shipping]);

  // Wide pages (A4, US Letter) get separate numeric columns. A5 keeps a compact three-column table.
  const wide = body >= 480;
  type Column = { title: string; width: number; right?: boolean };
  const table: Column[] = delivery
    ? [{ title: "Item", width: body - 157 }, { title: "Quantity", width: 90, right: true }, { title: "Unit", width: 67 }]
    : wide
      ? [
          { title: "Item", width: body - 82 - 92 - 58 - (doc.style.showTax ? 48 : 0) },
          { title: "Qty", width: 58, right: true },
          { title: "Unit price", width: 82, right: true },
          ...(doc.style.showTax ? [{ title: "Tax", width: 48, right: true }] : []),
          { title: "Amount", width: 92, right: true },
        ]
      : [{ title: "Item", width: body - 195 }, { title: "Quantity", width: 90, right: true }, { title: "Line total", width: 105, right: true }];
  function cellX(col: number, value: string, size: number) {
    const left = margin + table.slice(0, col).reduce((sum, column) => sum + column.width, 0);
    return table[col].right ? left + table[col].width - 5 - text.measure(value, size) : left + 5;
  }
  function tableHead() {
    rect(y, 21, doc.style.template === "Corporate" ? accent : pale);
    const ink = doc.style.template === "Corporate" ? headingInk : black;
    table.forEach((column, col) => write(column.title, cellX(col, column.title, 9), y + 5, 9, ink));
    y += 22;
  }
  if (!isReceipt && doc.items.length) {
    ensure(43);
    tableHead();
    doc.items.forEach((item, index) => {
      const rate = totals.lines[index];
      const discount = !delivery && item.discountMode !== "None" && rate?.discount
        ? `Discount ${item.discountMode === "Percent" ? `${item.discount}%` : totals.format(rate.discount)}` : "";
      const quantity = [item.quantity, item.unit].filter(Boolean).join(" ");
      const details = [
        item.name,
        doc.style.showCodes && item.sku && `Code ${item.sku}`,
        item.description,
        !delivery && !wide && `Unit price ${totals.unitPrice(item.price)}`,
        !delivery && !wide && doc.style.showTax && item.tax && `Tax ${item.tax}%`,
        discount,
      ]
        .filter(Boolean)
        .join("\n");
      const values = delivery
        ? [details, item.quantity, item.unit]
        : wide
          ? [details, quantity, totals.unitPrice(item.price), ...(doc.style.showTax ? [item.tax ? `${item.tax}%` : "—"] : []), totals.format(rate.total)]
          : [details, quantity, totals.format(rate.total)];
      const lines = values.map((value, col) =>
        wrapLines(value, table[col].width - 11, (part) => text.measure(part, 9)),
      );
      let offset = 0;
      const count = Math.max(...lines.map((parts) => parts.length));
      // Keep rows of up to eight lines together; only longer rows continue across a page break.
      if (count <= 8 && y + count * 12 + 5 > bottom) {
        nextPage();
        tableHead();
      }
      while (offset < count) {
        if (y + 17 > bottom) {
          nextPage();
          tableHead();
        }
        const available = Math.max(1, Math.floor((bottom - y - 5) / 12));
        const take = Math.min(available, count - offset);
        if (index % 2) rect(y, take * 12 + 5, rgb(0.975, 0.98, 0.99));
        lines.forEach((parts, col) => {
          for (const [lineIndex, part] of parts
            .slice(offset, offset + take)
            .entries())
            write(part, cellX(col, part, 9), y + 2 + lineIndex * 12, 9);
        });
        y += take * 12 + 5;
        offset += take;
        line(y);
      }
    });
    y += 12;
  }
  if (isReceipt) {
    address("Payment received", [
      doc.receipt.paymentDate,
      doc.receipt.method,
      doc.receipt.transaction && `Transaction ${doc.receipt.transaction}`,
    ]);
  }
  if (!delivery) {
    const entries: [string, bigint][] = isReceipt
      ? [["Amount received", totals.total]]
      : [
          [
            doc.accounting.pricing === "Inclusive"
              ? "Subtotal (tax inclusive)"
              : "Subtotal",
            totals.subtotal,
          ],
          ["Line discounts", -totals.lineDiscount],
          ["Document discount", -totals.documentDiscount],
          ...(doc.style.showTax
            ? totals.taxTotals.map(([label, amount]): [string, bigint] => [
                label +
                  (doc.accounting.pricing === "Inclusive" ? " (included)" : ""),
                amount,
              ])
            : []),
          ["Shipping and charges", totals.shipping],
          ["Rounding", totals.rounding],
          ["Grand total", totals.total],
          ...(doc.style.showPayment
            ? ([
                ["Amount paid", totals.payment],
                [
                  totals.balance < BigInt(0) ? "Credit balance" : "Balance due",
                  totals.balance < BigInt(0) ? -totals.balance : totals.balance,
                ],
              ] as [string, bigint][])
            : []),
        ];
    const shown = entries.filter(
      ([label, value]) =>
        value !== BigInt(0) ||
        ["Grand total", "Balance due", "Amount received"].includes(label),
    );
    ensure(shown.length * 20 + 15);
    for (const [label, value] of shown) {
      const formatted = totals.format(value);
      if (["Grand total", "Amount received", "Balance due"].includes(label))
        rect(y, 20);
      write(label, margin + 5, y + 4);
      write(formatted, width - margin - text.measure(formatted, 10) - 5, y + 4);
      y += 20;
    }
    y += 7;
  }
  address("Payment terms", [
    fields.payment && doc.style.showPayment && doc.details.paymentTerms,
  ]);
  address("Payment instructions", [
    fields.payment && doc.style.showPayment && doc.company.bank,
    fields.payment && doc.style.showPayment && doc.company.payment,
  ]);
  address("Delivery terms", [fields.delivery && doc.details.deliveryTerms]);
  address("Notes", [doc.details.notes]);
  address("Terms and conditions", [doc.details.terms]);
  if (signature) {
    const dimensions = signature.scaleToFit(104, 53);
    ensure(dimensions.height + 31);
    const x =
      doc.style.signaturePosition === "Right" ? width - margin - 109 : margin;
    page.drawImage(signature, {
      ...dimensions,
      x,
      y: height - y - dimensions.height - 6,
    });
    write("Authorized signature", x, y + dimensions.height + 10, 9, muted);
  }

  const pages = pdf.getPages();
  for (const [index, current] of pages.entries()) {
    page = current;
    line(height - 37);
    const footer = wrapLines(doc.style.footer, body - 65, (part) =>
      text.measure(part, 8),
    );
    if (footer[0]) write(footer[0], margin, height - 30, 8, muted);
    if (footer[1]) write(footer[1], margin, height - 19, 8, muted);
    const count = `${index + 1} / ${pages.length}`;
    write(
      count,
      width - margin - text.measure(count, 8),
      height - 30,
      8,
      muted,
    );
  }
  return { bytes: await pdf.save(), pages: pages.length };
}
