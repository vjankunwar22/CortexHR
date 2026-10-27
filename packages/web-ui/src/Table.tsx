import type { ReactNode } from "react";

export type Column<T> = { header: string; cell: (row: T) => ReactNode };

export function Table<T>({
  columns,
  rows,
  rowKey,
  empty = "No records",
}: {
  columns: Column<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  empty?: ReactNode;
}) {
  return (
    <table className="w-full border-collapse text-left text-sm">
      <thead>
        <tr className="border-b border-line text-muted">
          {columns.map(c => (
            <th key={c.header} scope="col" className="px-3 py-2 font-medium">
              {c.header}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.length === 0 && (
          <tr>
            <td colSpan={columns.length} className="px-3 py-6 text-center text-muted">
              {empty}
            </td>
          </tr>
        )}
        {rows.map(r => (
          <tr key={rowKey(r)} className="border-b border-line">
            {columns.map(c => (
              <td key={c.header} className="px-3 py-2">
                {c.cell(r)}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
