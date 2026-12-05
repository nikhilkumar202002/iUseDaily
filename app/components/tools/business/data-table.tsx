"use client";

import { useState } from "react";
import type { DataRow } from "@/src/components/tools/processors/tabular/cleaner";
import { buttonClass, hintClass } from "./controls";

export function DataTable({ headers, rows, label, selectableColumns, selectableRows, columns, selectedRows, onColumn, onRow, invalid, onSort }: {
  headers: string[];
  rows: DataRow[];
  label: string;
  selectableColumns?: boolean;
  selectableRows?: boolean;
  columns?: number[];
  selectedRows?: ReadonlySet<number>;
  onColumn?: (index: number, checked: boolean) => void;
  onRow?: (id: number, checked: boolean) => void;
  invalid?: ReadonlySet<string>;
  onSort?: (index: number) => void;
}) {
  const [page, setPage] = useState(0);
  const [widths, setWidths] = useState<Record<number, number>>({});
  const pageSize = 20;
  const last = Math.max(0, Math.ceil(rows.length / pageSize) - 1);
  const visiblePage = Math.min(page, last);
  return <div className="grid min-w-0 gap-3">
    <div className="max-h-[32rem] overflow-auto rounded-xl border border-border focus-visible:outline-2 focus-visible:outline-primary" role="region" aria-label={label} tabIndex={0}>
      <table className="w-full table-fixed border-separate border-spacing-0 text-left text-sm" style={{ minWidth: 54 + headers.reduce((sum, _, index) => sum + (widths[index] ?? 164), 0) }}>
        <colgroup><col style={{ width: 54 }} />{headers.map((_, index) => <col key={index} style={{ width: widths[index] ?? 164 }} />)}</colgroup>
        <thead className="sticky top-0 z-10 bg-muted text-foreground">
          <tr>
            <th scope="col" className="border-b px-2 py-3">Row</th>
            {headers.map((column, index) => <th key={index} scope="col" className="border-b border-l p-2 align-top">
              <div className="flex items-start gap-2">
                {selectableColumns && <input aria-label={`Select column ${column}`} type="checkbox" checked={columns?.includes(index) ?? false} onChange={(event) => onColumn?.(index, event.target.checked)} />}
                {onSort
                  ? <button type="button" className="min-w-0 break-words rounded text-left underline-offset-4 hover:underline focus-visible:outline-2" onClick={() => onSort(index)} title="Toggle sort order">{column}</button>
                  : <span className="min-w-0 break-words">{column}</span>}
              </div>
              {selectableColumns && <input className="mt-1 block w-full accent-primary" type="range" min={100} max={360} step={8} value={widths[index] ?? 164}
                aria-label={`Width of column ${column}`} onChange={(event) => setWidths({ ...widths, [index]: Number(event.target.value) })} />}
            </th>)}
          </tr>
        </thead>
        <tbody>
          {rows.slice(visiblePage * pageSize, (visiblePage + 1) * pageSize).map(({ id, cells }) => <tr key={id} className="odd:bg-card even:bg-muted/30">
            <th scope="row" className="border-b p-2 align-top text-xs text-muted-foreground">
              {selectableRows && <input type="checkbox" aria-label={`Select row ${id}`} className="mb-1 block" checked={selectedRows?.has(id) ?? false}
                onChange={(event) => onRow?.(id, event.target.checked)} />}{id}
            </th>
            {headers.map((_, index) => {
              const flagged = invalid?.has(`${id}:${index}`);
              return <td key={index} className={`border-b border-l p-2 align-top ${flagged ? "bg-destructive/10 text-destructive" : ""}`}>
                {flagged && <span className="sr-only">Invalid value. </span>}
                <span className="line-clamp-3 whitespace-pre-wrap wrap-anywhere" title={cells[index]}>{cells[index] || "—"}</span>
              </td>;
            })}
          </tr>)}
          {!rows.length && <tr><td className="p-4 text-muted-foreground" colSpan={headers.length + 1}>No rows to display.</td></tr>}
        </tbody>
      </table>
    </div>
    {last > 0 && <div className="flex flex-wrap items-center justify-between gap-2">
      <span className={hintClass}>Page {visiblePage + 1} of {last + 1} · {rows.length.toLocaleString("en-US")} rows</span>
      <div className="flex gap-2">
        <button className={buttonClass} type="button" disabled={!visiblePage} onClick={() => setPage(visiblePage - 1)}>Previous</button>
        <button className={buttonClass} type="button" disabled={visiblePage === last} onClick={() => setPage(visiblePage + 1)}>Next</button>
      </div>
    </div>}
  </div>;
}
