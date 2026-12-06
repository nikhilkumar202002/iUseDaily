"use client";

import { FormatterWorkspace } from "../formatter-view";

export default function SqlFormatter() {
  return <FormatterWorkspace config={{
    languages: [["sql", "SQL"]],
    editorLanguage: () => "sql",
    accept: ".sql,text/plain",
    extension: () => "sql",
    samples: { sql: "select o.id, o.created_at, c.name as customer, sum(i.qty * i.price) as total from orders o join customers c on c.id = o.customer_id left join order_items i on i.order_id = o.id where o.status in ('paid','shipped') and o.created_at >= '2026-01-01' group by o.id, o.created_at, c.name having sum(i.qty * i.price) > 100 order by total desc limit 20;" },
    notice: "Formatting changes layout only. Queries are never run, no database connection is made, and a formatted query is not guaranteed to be valid for your database.",
  }} />;
}
