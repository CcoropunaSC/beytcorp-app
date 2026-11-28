import type { ReactNode } from 'react';
import type { Column } from './DataTable';

/** Acciones de una fila, alineadas a la derecha y siempre en el mismo orden. */
export function RowActions({ children }: { children: ReactNode }) {
  return <div className="flex items-center justify-end gap-2 whitespace-nowrap">{children}</div>;
}

/** Última columna "Acciones" de una tabla (encabezado y celdas a la derecha). */
export function actionsColumn<T>(render: (row: T) => ReactNode): Column<T> {
  return {
    header: 'Acciones',
    align: 'right',
    cell: (row) => <RowActions>{render(row)}</RowActions>,
  };
}
