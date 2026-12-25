import { Fragment, type ReactNode } from "react";
import { EmptyState } from "@/components/ui/EmptyState";

export interface DataTableColumn<Row> {
  id: string;
  header: ReactNode;
  cell: (row: Row) => ReactNode;
  className?: string;
}

interface DataTableProps<Row> {
  label: string;
  columns: readonly DataTableColumn<Row>[];
  rows: readonly Row[];
  rowKey: (row: Row) => string;
  search?: ReactNode;
  actions?: (row: Row) => ReactNode;
  renderRow?: (row: Row) => ReactNode;
  emptyTitle?: string;
  emptyDescription?: ReactNode;
}

export function DataTable<Row>({
  label,
  columns,
  rows,
  rowKey,
  search,
  actions,
  renderRow,
  emptyTitle = "No records found.",
  emptyDescription,
}: DataTableProps<Row>) {
  return (
    <section className="mt-4 min-w-0">
      {search && <div className="mb-3">{search}</div>}
      {rows.length === 0 ? (
        <EmptyState title={emptyTitle} description={emptyDescription} />
      ) : (
        <div role="region" tabIndex={0} aria-label={label} className="max-w-full overflow-x-auto border border-border">
          <table className="w-full border-collapse text-sm">
            <thead className="sticky top-0 z-10 bg-surface">
              <tr className="h-10 border-b border-border">
                {columns.map((column) => (
                  <th key={column.id} scope="col" className={`whitespace-nowrap px-3 text-left text-xs font-semibold uppercase tracking-wide ${column.className ?? ""}`}>
                    {column.header}
                  </th>
                ))}
                {actions && <th scope="col" className="whitespace-nowrap px-3 text-left text-xs font-semibold uppercase tracking-wide">Actions</th>}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => renderRow
                ? <Fragment key={rowKey(row)}>{renderRow(row)}</Fragment>
                : (
                  <tr key={rowKey(row)} className="min-h-10 border-b border-border last:border-b-0">
                    {columns.map((column) => (
                      <td key={column.id} className={`min-h-10 px-3 py-2 align-middle ${column.className ?? ""}`}>
                        {column.cell(row)}
                      </td>
                    ))}
                    {actions && <td className="min-h-10 px-3 py-2 align-middle">{actions(row)}</td>}
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
