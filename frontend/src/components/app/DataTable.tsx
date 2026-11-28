import type { ReactNode } from 'react';
import { Empty } from './Panel';

export type Column<T> = {
  header: string;
  cell: (row: T) => ReactNode;
  className?: string;
  /** `right` para montos y para la columna de acciones. */
  align?: 'left' | 'right';
};

const ALIGN = { left: 'text-left', right: 'text-right' } as const;

function Head<T>({ columns }: { columns: readonly Column<T>[] }) {
  return (
    <thead className="bg-surface-2 text-xs tracking-wide text-muted uppercase">
      <tr>
        {columns.map((column) => (
          <th
            key={column.header}
            scope="col"
            className={`px-4 py-3 font-medium ${ALIGN[column.align ?? 'left']}`}
          >
            {column.header}
          </th>
        ))}
      </tr>
    </thead>
  );
}

/** Tabla simple y accesible (encabezados `th`, desplazamiento horizontal en móvil). */
export function DataTable<T>({
  rows,
  columns,
  rowKey,
  empty,
  caption,
}: {
  rows: readonly T[];
  columns: readonly Column<T>[];
  rowKey: (row: T) => string;
  empty: string;
  caption?: string;
}) {
  if (rows.length === 0) return <Empty>{empty}</Empty>;
  return (
    <div className="overflow-x-auto rounded-xl border border-line">
      <table className="w-full min-w-[640px] text-left text-sm">
        {caption ? <caption className="sr-only">{caption}</caption> : null}
        <Head columns={columns} />
        <tbody className="divide-y divide-line">
          {rows.map((row) => (
            <tr key={rowKey(row)} className="align-middle hover:bg-surface-2/60">
              {columns.map((column) => (
                <td
                  key={column.header}
                  className={`${column.className ?? 'px-4 py-3 text-body'} ${ALIGN[column.align ?? 'left']}`}
                >
                  {column.cell(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
