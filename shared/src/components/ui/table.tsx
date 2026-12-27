import type { ComponentProps, ReactNode } from "react";
import { cn } from "@shared/lib/utils";

export const Table = ({ className, ...p }: ComponentProps<"table">) => <table className={cn("w-full border-separate border-spacing-0", className)} {...p} />;
export const TableHead = ({ className, ...p }: ComponentProps<"th">) => (
  <th scope="col" className={cn("border-b-2 border-stone py-[9px] pr-4 text-left align-bottom text-sm font-normal text-muted-foreground last:pr-0", className)} {...p} />
);
export const TableCell = ({ className, ...p }: ComponentProps<"td">) => <td className={cn("border-b border-border py-[13px] pr-4 align-top last:pr-0", className)} {...p} />;

export interface Row { key: string; cells: ReactNode[] }
export interface GroupRow { key: string; group: string }

/** On a phone or tablet each row becomes a block, with the column name beside each value. */
export function DataTable({ columns, rows, plain, empty = "Nothing here yet." }: { columns: string[]; rows: (Row | GroupRow)[]; plain?: boolean; empty?: string }) {
  if (!rows.length) return <p className="text-muted-foreground">{empty}</p>;
  return (
    <Table className={cn(!plain && "-my-2 [&_tbody_tr:last-child_td]:border-b-0")}>
      <thead className="max-tbl:sr-only"><tr>{columns.map((c, i) => <TableHead key={i}>{c}</TableHead>)}</tr></thead>
      <tbody>
        {rows.map((r) =>
          "group" in r ? (
            <tr key={r.key}><th scope="colgroup" colSpan={columns.length} className="border-b border-border bg-muted px-3 py-2 text-left font-semibold">{r.group}</th></tr>
          ) : (
            <tr key={r.key} className="max-tbl:grid max-tbl:border-b max-tbl:py-2.5 max-tbl:last:border-b-0">
              {r.cells.map((cell, i) => (
                <TableCell key={i} data-label={columns[i]} className="max-tbl:relative max-tbl:border-0 max-tbl:py-[3px] max-tbl:pr-0 max-tbl:pl-28 max-tbl:before:absolute max-tbl:before:left-0 max-tbl:before:text-sm max-tbl:before:text-muted-foreground max-tbl:before:content-[attr(data-label)]">{cell}</TableCell>
              ))}
            </tr>
          ),
        )}
      </tbody>
    </Table>
  );
}
